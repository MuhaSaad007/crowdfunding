console.log('Create Campaign page loaded')

let currentUser = null

document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication()
    setupCreateForm()
    setupImagePreview()
    setMinimumDate()
})

function checkAuthentication() {
    try {
        const userStr = localStorage.getItem('user')
        if (userStr && userStr !== 'null') {
            currentUser = JSON.parse(userStr)
            console.log('User authenticated:', currentUser.name)
            updateAuthUI()
        } else {
            console.log('User not authenticated')
            alert('Please login first to create a campaign!')
            const redirectParam = encodeURIComponent(window.location.href)
            PathHelper.goToPageWithParams('login.html', { redirect: redirectParam })
            return
        }
    } catch (error) {
        console.error('Auth error:', error)
        alert('Please login first!')
        PathHelper.goToPage('login.html')
    }
}

function updateAuthUI() {
    const authLink = document.getElementById('authLink')
    const myCampaignsLink = document.getElementById('myCampaignsLink')
    const logoutBtn = document.getElementById('logoutBtn')
    
    if (authLink && currentUser) {
        authLink.textContent = currentUser.name
        authLink.href = '#'
    }
    
    if (myCampaignsLink && currentUser) {
        myCampaignsLink.style.display = 'inline'
        myCampaignsLink.href = PathHelper.getPage('my-campaigns.html')
    }
    
    if (logoutBtn && currentUser) {
        logoutBtn.style.display = 'inline'
        logoutBtn.onclick = function() {
            localStorage.removeItem('user')
            alert('Logged out successfully!')
            PathHelper.goToPage('index.html')
        }
    }
}

function setupCreateForm() {
    const form = document.getElementById('createForm')
    if (form) {
        form.addEventListener('submit', handleCreateCampaign)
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
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)
        dateInput.min = tomorrow.toISOString().split('T')[0]
    }
}

async function handleCreateCampaign(e) {
    e.preventDefault()
    console.log('Creating campaign...')

    if (!currentUser) {
        alert('Please login first!')
        return
    }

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
        let imageBase64 = ''
        if (imageFile && imageFile.size > 0) {
            if (imageFile.size > 5 * 1024 * 1024) {
                throw new Error('Image size must be less than 5MB')
            }
            imageBase64 = await fileToBase64(imageFile)
        }

        const campaignData = {
            title: title,
            description: description,
            goal: goal,
            deadline: deadline,
            category: category,
            image: imageBase64,
            rewards: rewards,
            creatorId: currentUser.id,
            isApproved: false,
            createdAt: new Date().toISOString()
        }

        console.log('Sending campaign data...')

        const response = await fetch('http://localhost:3000/campaigns', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(campaignData)
        })

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}))
            throw new Error(errorData.error || `Server error: ${response.status}`)
        }

        const result = await response.json()
        console.log('Campaign created:', result)

        showMessage('Campaign created successfully! It will be visible after admin approval.', 'success')
        
        e.target.reset()
        resetRewards()
        document.getElementById('imagePreview').style.display = 'none'

        setTimeout(() => {
            PathHelper.goToPage('my-campaigns.html')
        }, 3000)

    } catch (error) {
        console.error('Create campaign error:', error)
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
    console.log('Reward added')
}

function removeReward(button) {
    const container = document.getElementById('rewardsContainer')
    if (container.children.length > 1) {
        button.parentElement.remove()
        console.log('Reward removed')
    } else {
        alert('At least one reward is required!')
    }
}

function resetRewards() {
    const container = document.getElementById('rewardsContainer')
    container.innerHTML = `
        <div class="reward-item">
            <input type="text" placeholder="Reward title" class="reward-title" required />
            <input type="number" placeholder="Amount ($)" class="reward-amount" min="1" required />
            <textarea placeholder="Reward description (optional)" class="reward-description" rows="2"></textarea>
            <button type="button" onclick="removeReward(this)" class="btn-remove-reward">Remove</button>
        </div>
    `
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
    const btnText = document.getElementById('createBtnText')
    const btnLoading = document.getElementById('createBtnLoading')
    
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
    
    console.log(`${type.toUpperCase()}: ${text}`)
    
    if (type === 'success') {
        setTimeout(() => {
            message.style.display = 'none'
        }, 8000)
    }
}

window.addReward = addReward
window.removeReward = removeReward

console.log('Create campaign script ready')
