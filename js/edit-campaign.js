let currentUser = null
let currentCampaign = null
const campaignId = new URLSearchParams(window.location.search).get('id')

document.addEventListener('DOMContentLoaded', function() {
    loadCurrentUser()
    checkAuthentication()
    loadCampaignForEdit()
})

function loadCurrentUser() {
    try {
        const userStr = localStorage.getItem('user')
        if (userStr && userStr !== 'null') {
            currentUser = JSON.parse(userStr)
        } else {
            currentUser = null
        }
    } catch (error) {
        currentUser = null
    }
}

function checkAuthentication() {
    if (!currentUser) {
        alert('Please login first!')
        window.location.href = 'login.html'
        return
    }
}

async function loadCampaignForEdit() {
    if (!campaignId) {
        showError()
        return
    }

    try {
        const response = await fetch('http://localhost:3000/campaigns')
        const campaigns = await response.json()
        
        currentCampaign = campaigns.find(c => c.id == campaignId)
        
        if (!currentCampaign) {
            showError('Campaign not found')
            return
        }
        
        if (currentCampaign.creatorId != currentUser.id) {
            showError('You can only edit your own campaigns')
            return
        }
        
        if (!currentCampaign.isApproved) {
            showError('You can only edit approved campaigns')
            return
        }
        
        populateEditForm()
        
    } catch (error) {
        console.error('Error loading campaign:', error)
        showError('Failed to load campaign')
    } finally {
        document.getElementById('loading').style.display = 'none'
    }
}

function populateEditForm() {
    const form = document.getElementById('editForm')
    const container = document.getElementById('editContainer')
    
    form.querySelector('[name="title"]').value = currentCampaign.title
    form.querySelector('[name="description"]').value = currentCampaign.description
    form.querySelector('[name="goal"]').value = currentCampaign.goal
    form.querySelector('[name="deadline"]').value = currentCampaign.deadline
    form.querySelector('[name="category"]').value = currentCampaign.category
    
    if (currentCampaign.image) {
        document.getElementById('currentImage').style.display = 'block'
        document.getElementById('currentImageDisplay').src = currentCampaign.image
    }
    
    populateRewards()
    setupEditForm()
    setupImagePreview()
    setMinimumDate()
    
    container.style.display = 'block'
}

function populateRewards() {
    const container = document.getElementById('rewardsContainer')
    
    if (currentCampaign.rewards && currentCampaign.rewards.length > 0) {
        container.innerHTML = currentCampaign.rewards.map(reward => `
            <div class="reward-item">
                <input type="text" placeholder="Reward title" class="reward-title" value="${reward.title}" required />
                <input type="number" placeholder="Amount ($)" class="reward-amount" value="${reward.amount}" min="1" required />
                <textarea placeholder="Reward description (optional)" class="reward-description" rows="2">${reward.description || ''}</textarea>
                <button type="button" onclick="removeReward(this)" class="btn-remove-reward">Remove</button>
            </div>
        `).join('')
    } else {
        container.innerHTML = `
            <div class="reward-item">
                <input type="text" placeholder="Reward title" class="reward-title" required />
                <input type="number" placeholder="Amount ($)" class="reward-amount" min="1" required />
                <textarea placeholder="Reward description (optional)" class="reward-description" rows="2"></textarea>
                <button type="button" onclick="removeReward(this)" class="btn-remove-reward">Remove</button>
            </div>
        `
    }
}

function setupEditForm() {
    const form = document.getElementById('editForm')
    if (form) {
        form.addEventListener('submit', handleUpdateCampaign)
    }
}

function setupImagePreview() {
    const imageInput = document.querySelector('input[name="image"]')
    if (imageInput) {
        imageInput.addEventListener('change', function(e) {
            const file = e.target.files[0]
            const preview = document.getElementById('imagePreview')
            const previewImg = document.getElementById('previewImg')
            
            if (file) {
                const reader = new FileReader()
                reader.onload = function(e) {
                    previewImg.src = e.target.result
                    preview.style.display = 'block'
                }
                reader.readAsDataURL(file)
            } else {
                preview.style.display = 'none'
            }
        })
    }
}

function setMinimumDate() {
    const dateInput = document.querySelector('input[name="deadline"]')
    if (dateInput) {
        const today = new Date()
        dateInput.min = today.toISOString().split('T')[0]
    }
}

async function handleUpdateCampaign(e) {
    e.preventDefault()

    const formData = new FormData(e.target)
    
    const title = formData.get('title')?.trim()
    const description = formData.get('description')?.trim()
    const goal = parseFloat(formData.get('goal'))
    const deadline = formData.get('deadline')
    const category = formData.get('category')
    const imageFile = formData.get('image')

    if (!title || !description || !goal || !deadline || !category) {
        showMessage('Please fill in all required fields', 'error')
        return
    }

    if (goal < 100) {
        showMessage('Minimum goal is $100', 'error')
        return
    }

    if (new Date(deadline) <= new Date()) {
        showMessage('Deadline must be in the future', 'error')
        return
    }

    const rewards = collectRewards()
    if (rewards.length === 0) {
        showMessage('Please add at least one reward', 'error')
        return
    }

    setButtonLoading(true)

    try {
        let imageBase64 = currentCampaign.image
        
        if (imageFile && imageFile.size > 0) {
            if (imageFile.size > 5 * 1024 * 1024) {
                throw new Error('Image size must be less than 5MB')
            }
            imageBase64 = await fileToBase64(imageFile)
        }

        const updatedData = {
            title: title,
            description: description,
            goal: goal,
            deadline: deadline,
            category: category,
            image: imageBase64,
            rewards: rewards,
            updatedAt: new Date().toISOString()
        }

        const response = await fetch(`http://localhost:3000/campaigns/${campaignId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        })

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}))
            throw new Error(errorData.error || `Server error: ${response.status}`)
        }

        showMessage('Campaign updated successfully!', 'success')

        setTimeout(() => {
            window.location.href = 'my-campaigns.html'
        }, 2000)

    } catch (error) {
        console.error('Update campaign error:', error)
        showMessage(error.message, 'error')
    } finally {
        setButtonLoading(false)
    }
}

function collectRewards() {
    const rewards = []
    const rewardItems = document.querySelectorAll('.reward-item')
    
    rewardItems.forEach((item, index) => {
        const title = item.querySelector('.reward-title')?.value?.trim()
        const amount = parseFloat(item.querySelector('.reward-amount')?.value)
        const description = item.querySelector('.reward-description')?.value?.trim()
        
        if (title && amount > 0) {
            rewards.push({
                id: index + 1,
                title: title,
                amount: amount,
                description: description || ''
            })
        }
    })
    
    return rewards
}

function addReward() {
    const container = document.getElementById('rewardsContainer')
    const rewardItem = document.createElement('div')
    rewardItem.className = 'reward-item'
    rewardItem.innerHTML = `
        <input type="text" placeholder="Reward title" class="reward-title" required />
        <input type="number" placeholder="Amount ($)" class="reward-amount" min="1" required />
        <textarea placeholder="Reward description (optional)" class="reward-description" rows="2"></textarea>
        <button type="button" onclick="removeReward(this)" class="btn-remove-reward">Remove</button>
    `
    container.appendChild(rewardItem)
}

function removeReward(button) {
    const container = document.getElementById('rewardsContainer')
    if (container.children.length > 1) {
        button.parentElement.remove()
    } else {
        alert('At least one reward is required!')
    }
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
    })
}

function setButtonLoading(loading) {
    const btn = document.querySelector('.btn-create-campaign')
    const btnText = document.getElementById('updateBtnText')
    const btnLoading = document.getElementById('updateBtnLoading')
    
    btn.disabled = loading
    btnText.style.display = loading ? 'none' : 'inline'
    btnLoading.style.display = loading ? 'inline' : 'none'
}

function showMessage(text, type) {
    const message = document.getElementById('message')
    if (!message) return
    
    message.textContent = text
    message.className = `message ${type}`
    message.style.display = 'block'
    
    if (type === 'success') {
        setTimeout(() => {
            message.style.display = 'none'
        }, 5000)
    }
}

function showError(errorMsg = null) {
    document.getElementById('loading').style.display = 'none'
    document.getElementById('error').style.display = 'block'
    
    if (errorMsg) {
        document.querySelector('#error p').textContent = errorMsg
    }
}

window.addReward = addReward
window.removeReward = removeReward
