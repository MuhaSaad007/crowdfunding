console.log('Support page loaded')

const urlParams = new URLSearchParams(window.location.search)
const campaignId = urlParams.get('campaign')
const preselectedReward = urlParams.get('reward')
const preselectedAmount = urlParams.get('amount')

let currentUser = null
let campaign = null
let selectedReward = null
let selectedPaymentMethod = 'credit-card'

document.addEventListener('DOMContentLoaded', function() {
    loadCurrentUser()
    checkAuthentication()
    loadCampaignForSupport()
    setupEventListeners()
})

function loadCurrentUser() {
    try {
        const userStr = localStorage.getItem('user')
        if (userStr && userStr !== 'null') {
            currentUser = JSON.parse(userStr)
            updateAuthUI()
        }
    } catch (error) {
        currentUser = null
    }
}

function checkAuthentication() {
    if (!currentUser) {
        alert('Please login first!')
        window.location.href = `login.html?redirect=support.html?campaign=${campaignId}`
        return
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
    }
    
    if (logoutBtn && currentUser) {
        logoutBtn.style.display = 'inline'
        logoutBtn.onclick = function() {
            localStorage.removeItem('user')
            window.location.href = 'index.html'
        }
    }
}

async function loadCampaignForSupport() {
    if (!campaignId) {
        showError('No campaign specified')
        return
    }

    try {
        const response = await fetch('http://localhost:3000/campaigns')
        const campaigns = await response.json()
        
        campaign = campaigns.find(c => c.id == campaignId)
        
        if (!campaign) {
            showError('Campaign not found')
            return
        }
        
        if (!campaign.isApproved) {
            showError('Campaign is not available for support')
            return
        }
        
        const daysLeft = calculateDaysLeft(campaign.deadline)
        if (daysLeft <= 0) {
            showError('Campaign has ended')
            return
        }
        
        displaySupportPage()
        
    } catch (error) {
        console.error('Error loading campaign:', error)
        showError('Failed to load campaign')
    }
}

function displaySupportPage() {
    document.getElementById('loading').style.display = 'none'
    document.getElementById('supportPage').style.display = 'block'
    
    // Display campaign summary
    const summaryDiv = document.getElementById('campaignSummary')
    summaryDiv.innerHTML = `
        <div class="summary-image">
            ${campaign.image ? 
                `<img src="${campaign.image}" alt="${campaign.title}">` :
                '<div class="placeholder-mini">No Image</div>'
            }
        </div>
        <div class="summary-info">
            <h3>${campaign.title}</h3>
            <p>by Creator #${campaign.creatorId}</p>
            <div class="summary-stats">
                <span>Goal: $${campaign.goal.toLocaleString()}</span>
                <span>Category: ${campaign.category}</span>
            </div>
        </div>
    `
    
    // Display rewards
    displayRewards()
    
    // Preselect reward if specified
    if (preselectedReward && preselectedAmount) {
        selectRewardById(preselectedReward)
        document.getElementById('pledgeAmount').value = preselectedAmount
    }
}

function displayRewards() {
    const rewardsDiv = document.getElementById('rewardsSelection')
    
    if (!campaign.rewards || campaign.rewards.length === 0) {
        rewardsDiv.innerHTML = '<p>No rewards available for this campaign.</p>'
        return
    }
    
    const html = campaign.rewards.map(reward => `
        <div class="reward-option" data-reward-id="${reward.id}" onclick="selectReward(${reward.id}, ${reward.amount})">
            <input type="radio" name="reward" value="${reward.id}" />
            <div class="reward-content">
                <div class="reward-info">
                    <h4>${reward.title}</h4>
                    <p class="reward-amount">$${reward.amount}+</p>
                    ${reward.description ? `<p class="reward-description">${reward.description}</p>` : ''}
                </div>
            </div>
        </div>
    `).join('')
    
    rewardsDiv.innerHTML = html
}

function selectReward(rewardId, minAmount) {
    // Remove previous selection
    document.querySelectorAll('.reward-option').forEach(option => {
        option.classList.remove('selected')
        option.querySelector('input').checked = false
    })
    
    // Select new reward
    const selectedOption = document.querySelector(`[data-reward-id="${rewardId}"]`)
    selectedOption.classList.add('selected')
    selectedOption.querySelector('input').checked = true
    
    // Update amount
    const amountInput = document.getElementById('pledgeAmount')
    if (parseInt(amountInput.value) < minAmount) {
        amountInput.value = minAmount
    }
    amountInput.min = minAmount
    
    selectedReward = campaign.rewards.find(r => r.id == rewardId)
}

function selectRewardById(rewardId) {
    const reward = campaign.rewards.find(r => r.id == rewardId)
    if (reward) {
        selectReward(rewardId, reward.amount)
    }
}

function setAmount(amount) {
    document.getElementById('pledgeAmount').value = amount
    
    // Auto-select appropriate reward
    if (campaign.rewards) {
        const suitableReward = campaign.rewards
            .filter(r => r.amount <= amount)
            .sort((a, b) => b.amount - a.amount)[0]
        
        if (suitableReward) {
            selectReward(suitableReward.id, suitableReward.amount)
        }
    }
}

function setupEventListeners() {
    // Payment method selection
    document.querySelectorAll('.payment-method').forEach(method => {
        method.addEventListener('click', function() {
            document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('selected'))
            this.classList.add('selected')
            
            selectedPaymentMethod = this.dataset.method
            
            // Show/hide payment forms
            if (selectedPaymentMethod === 'credit-card') {
                document.getElementById('cardForm').style.display = 'block'
                document.getElementById('paypalForm').style.display = 'none'
            } else {
                document.getElementById('cardForm').style.display = 'none'
                document.getElementById('paypalForm').style.display = 'block'
            }
        })
    })
    
    // Support form submission
    const supportForm = document.getElementById('supportForm')
    if (supportForm) {
        supportForm.addEventListener('submit', handleSupport)
    }
}

async function handleSupport(e) {
    e.preventDefault()
    
    const amount = parseFloat(document.getElementById('pledgeAmount').value)
    
    if (!amount || amount < 1) {
        alert('Please enter a valid amount')
        return
    }
    
    if (!selectedReward) {
        alert('Please select a reward')
        return
    }
    
    if (amount < selectedReward.amount) {
        alert(`Minimum amount for this reward is $${selectedReward.amount}`)
        return
    }
    
    // Simulate payment processing
    const submitBtn = document.querySelector('.btn-complete-support')
    const originalText = submitBtn.textContent
    submitBtn.textContent = 'Processing...'
    submitBtn.disabled = true
    
    try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 2000))
        
        // Create pledge record
        const pledgeData = {
            campaignId: parseInt(campaignId),
            userId: currentUser.id,
            amount: amount,
            rewardId: selectedReward.id,
            paymentMethod: selectedPaymentMethod,
            createdAt: new Date().toISOString()
        }
        
        const response = await fetch('http://localhost:3000/pledges', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pledgeData)
        })
        
        if (!response.ok) {
            throw new Error('Failed to process pledge')
        }
        
        // Show success page
        showSuccessPage(amount, selectedReward.title, selectedPaymentMethod)
        
    } catch (error) {
        console.error('Support error:', error)
        alert('Failed to process your support. Please try again.')
    } finally {
        submitBtn.textContent = originalText
        submitBtn.disabled = false
    }
}

function showSuccessPage(amount, rewardTitle, paymentMethod) {
    document.getElementById('supportPage').style.display = 'none'
    document.getElementById('successPage').style.display = 'block'
    
    // Update success details
    document.getElementById('successCampaignTitle').textContent = campaign.title
    document.getElementById('successAmount').textContent = `$${amount.toLocaleString()}`
    document.getElementById('successReward').textContent = rewardTitle
    document.getElementById('successPayment').textContent = paymentMethod === 'credit-card' ? 'Credit Card' : 'PayPal'
}

function calculateDaysLeft(deadline) {
    const today = new Date()
    const endDate = new Date(deadline)
    const timeDiff = endDate - today
    const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24))
    return Math.max(0, daysLeft)
}

function showError(message) {
    document.getElementById('loading').style.display = 'none'
    document.getElementById('error').style.display = 'block'
    document.getElementById('errorMessage').textContent = message
}

window.selectReward = selectReward
window.setAmount = setAmount
