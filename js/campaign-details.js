console.log('Campaign Details page loaded')

const urlParams = new URLSearchParams(window.location.search)
const campaignId = urlParams.get('id')

console.log('Looking for campaign ID:', campaignId)

let currentUser = null

document.addEventListener('DOMContentLoaded', function() {
    loadCurrentUser()
    updateAuthUI()
    
    if (!campaignId) {
        showError()
        return
    }
    
    loadCampaignDetails(campaignId)
})

function loadCurrentUser() {
    try {
        const userStr = localStorage.getItem('user')
        if (userStr && userStr !== 'null') {
            currentUser = JSON.parse(userStr)
        }
    } catch (error) {
        currentUser = null
    }
}

function updateAuthUI() {
    const authLink = document.getElementById('authLink')
    const myCampaignsLink = document.getElementById('myCampaignsLink')
    const logoutBtn = document.getElementById('logoutBtn')
    
    if (authLink) {
        if (currentUser) {
            authLink.textContent = currentUser.name
            authLink.href = '#'
        } else {
            authLink.textContent = 'Login'
            authLink.href = PathHelper.getPage('login.html')
        }
    }
    
    if (myCampaignsLink && currentUser) {
        myCampaignsLink.style.display = 'inline'
        myCampaignsLink.href = PathHelper.getPage('my-campaigns.html')
    }
    
    if (logoutBtn) {
        logoutBtn.style.display = currentUser ? 'inline' : 'none'
        logoutBtn.onclick = function() {
            localStorage.removeItem('user')
            PathHelper.goToPage('index.html')
        }
    }
}

async function loadCampaignDetails(id) {
    try {
        console.log('Loading campaign details for ID:', id)
        
        const response = await fetch(`http://localhost:3000/campaigns`)
        const campaigns = await response.json()
        
        const campaign = campaigns.find(c => c.id == id)
        
        if (!campaign) {
            showError()
            return
        }
        
        const currentAmount = Math.floor(Math.random() * campaign.goal * 0.8)
        const progressPercent = Math.round((currentAmount / campaign.goal) * 100)
        const daysLeft = calculateDaysLeft(campaign.deadline)
        const backersCount = Math.floor(Math.random() * 150) + 10
        
        displayCampaignDetails({
            ...campaign,
            currentAmount,
            progressPercent,
            daysLeft,
            backersCount
        })
        
    } catch (error) {
        console.error('Error loading campaign:', error)
        showError()
    }
}

function displayCampaignDetails(campaign) {
    console.log('Displaying campaign details:', campaign.title)
    
    const detailsDiv = document.getElementById('campaignDetails')
    const loadingDiv = document.getElementById('loading')
    
    loadingDiv.style.display = 'none'
    detailsDiv.style.display = 'block'
    
    detailsDiv.innerHTML = `
        <div class="campaign-details-page">
            <div class="campaign-hero">
                <div class="campaign-image-large">
                    ${campaign.image ? 
                        `<img src="${campaign.image}" alt="${campaign.title}" loading="lazy">` :
                        `<div class="placeholder-image-large">
                            <div class="placeholder-content">
                                <h2>No Image</h2>
                                <p>No image available</p>
                            </div>
                        </div>`
                    }
                </div>
                <div class="campaign-summary">
                    <div class="campaign-category">
                        ${campaign.category || 'General'}
                    </div>
                    <h1>${campaign.title}</h1>
                    <div class="campaign-creator">
                        <span>By Creator #${campaign.creatorId}</span>
                    </div>
                    
                    <div class="progress-section">
                        <div class="progress-bar-large">
                            <div class="progress-fill" style="width: ${Math.min(campaign.progressPercent, 100)}%"></div>
                        </div>
                        
                        <div class="progress-stats">
                            <div class="stat">
                                <h3>$${campaign.currentAmount.toLocaleString()}</h3>
                                <p>pledged of $${campaign.goal.toLocaleString()} goal</p>
                            </div>
                            <div class="stat">
                                <h3>${campaign.backersCount}</h3>
                                <p>backers</p>
                            </div>
                            <div class="stat">
                                <h3>${campaign.daysLeft}</h3>
                                <p>days to go</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="support-section">
                        ${campaign.daysLeft > 0 ? `
                            <button class="btn-support-large" onclick="goToSupportPage('${campaign.id}')">
                                Back This Project
                            </button>
                            <p class="support-note">All or nothing. This project will only be funded if it reaches its goal by ${formatDate(campaign.deadline)}.</p>
                        ` : `
                            <button class="btn-support-large disabled" disabled>
                                Campaign Ended
                            </button>
                        `}
                    </div>
                </div>
            </div>
            
            <div class="campaign-content">
                <div class="content-main">
                    <div class="section">
                        <h2>About This Project</h2>
                        <div class="description-content">
                            ${campaign.description.split('\n').map(paragraph => `<p>${paragraph}</p>`).join('')}
                        </div>
                    </div>
                    
                    ${campaign.rewards && campaign.rewards.length > 0 ? `
                        <div class="section">
                            <h2>Rewards</h2>
                            <div class="rewards-grid">
                                ${campaign.rewards.map(reward => `
                                    <div class="reward-card" onclick="selectReward('${campaign.id}', '${reward.id}', ${reward.amount})">
                                        <div class="reward-amount">$${reward.amount}+</div>
                                        <h4>${reward.title}</h4>
                                        ${reward.description ? `<p>${reward.description}</p>` : ''}
                                        <div class="reward-action">
                                            <button class="btn-select-reward">Select Reward</button>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
                
                <div class="content-sidebar">
                    <div class="campaign-stats-card">
                        <h3>Campaign Stats</h3>
                        <div class="stats-list">
                            <div class="stat-item">
                                <span>Progress</span>
                                <strong>${campaign.progressPercent}% funded</strong>
                            </div>
                            <div class="stat-item">
                                <span>Goal</span>
                                <strong>$${campaign.goal.toLocaleString()}</strong>
                            </div>
                            <div class="stat-item">
                                <span>Raised</span>
                                <strong>$${campaign.currentAmount.toLocaleString()}</strong>
                            </div>
                            <div class="stat-item">
                                <span>Backers</span>
                                <strong>${campaign.backersCount}</strong>
                            </div>
                            <div class="stat-item">
                                <span>Days Left</span>
                                <strong>${campaign.daysLeft}</strong>
                            </div>
                            <div class="stat-item">
                                <span>Created</span>
                                <strong>${formatDate(campaign.createdAt)}</strong>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `
}

function goToSupportPage(campaignId) {
    if (!currentUser) {
        alert('Please login first!')
        const redirectParam = encodeURIComponent(`campaign-details.html?id=${campaignId}`)
        PathHelper.goToPageWithParams('login.html', { redirect: redirectParam })
        return
    }
    
    PathHelper.goToPageWithParams('support.html', { campaign: campaignId })
}

function selectReward(campaignId, rewardId, amount) {
    if (!currentUser) {
        alert('Please login first!')
        const redirectParam = encodeURIComponent(`campaign-details.html?id=${campaignId}`)
        PathHelper.goToPageWithParams('login.html', { redirect: redirectParam })
        return
    }
    
    PathHelper.goToPageWithParams('support.html', { 
        campaign: campaignId, 
        reward: rewardId, 
        amount: amount 
    })
}

function calculateDaysLeft(deadline) {
    const today = new Date()
    const endDate = new Date(deadline)
    const timeDiff = endDate - today
    const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24))
    return Math.max(0, daysLeft)
}

function formatDate(dateString) {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long', 
        day: 'numeric'
    })
}

function showError() {
    document.getElementById('loading').style.display = 'none'
    document.getElementById('error').style.display = 'block'
}
