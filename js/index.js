console.log('Starting CrowdFund App...')

let campaigns = []
let currentUser = null

const campaignsGrid = document.getElementById('campaigns')
const loadingDiv = document.getElementById('loading')
const emptyDiv = document.getElementById('empty')
const searchForm = document.getElementById('searchForm')
const authLink = document.getElementById('authLink')
const adminLink = document.getElementById('adminLink')
const createLink = document.getElementById('createLink')
const myCampaignsLink = document.getElementById('myCampaignsLink')
const logoutBtn = document.getElementById('logoutBtn')

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded')
    loadCurrentUser()
    updateAuthUI()
    loadCampaigns()
    setupEventListeners()
})

function loadCurrentUser() {
    try {
        const userStr = localStorage.getItem('user')
        if (userStr && userStr !== 'null') {
            currentUser = JSON.parse(userStr)
            console.log('User loaded:', currentUser.name)
        } else {
            currentUser = null
            console.log('No user logged in')
        }
    } catch (error) {
        console.error('Error loading user:', error)
        currentUser = null
        localStorage.removeItem('user')
    }
}

function updateAuthUI() {
    console.log('Updating auth UI for user:', currentUser?.name || 'Guest')
    
    const basePath = PathHelper.getBasePath()
    
    if (authLink) {
        if (currentUser) {
            authLink.textContent = currentUser.name
            authLink.href = '#'
        } else {
            authLink.textContent = 'Login'
            authLink.href = `${basePath}login.html`
        }
    }
    
    if (currentUser) {
        if (createLink) {
            createLink.style.display = 'inline'
            createLink.href = `${basePath}create.html`
            console.log('Create Campaign link shown')
        }
        if (myCampaignsLink) {
            myCampaignsLink.style.display = 'inline'
            myCampaignsLink.href = `${basePath}my-campaigns.html`
            console.log('My Campaigns link shown')
        }
        if (logoutBtn) {
            logoutBtn.style.display = 'inline'
            console.log('Logout button shown')
        }
        
        if (adminLink) {
            adminLink.style.display = currentUser.role === 'admin' ? 'inline' : 'none'
            if (currentUser.role === 'admin') {
                adminLink.href = `${basePath}admin.html`
            }
            console.log(currentUser.role === 'admin' ? 'Admin link shown' : 'Admin link hidden')
        }
    } else {
        if (createLink) {
            createLink.style.display = 'none'
            console.log('Create Campaign link hidden')
        }
        if (myCampaignsLink) {
            myCampaignsLink.style.display = 'none'
            console.log('My Campaigns link hidden')
        }
        if (adminLink) {
            adminLink.style.display = 'none'
            console.log('Admin link hidden')
        }
        if (logoutBtn) {
            logoutBtn.style.display = 'none'
            console.log('Logout button hidden')
        }
    }
}

function setupEventListeners() {
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            console.log('Logging out...')
            localStorage.removeItem('user')
            currentUser = null
            updateAuthUI()
            alert('You have been logged out!')
            
            if (PathHelper.isInHtmlFolder()) {
                window.location.href = 'index.html'
            } else {
                window.location.reload()
            }
        })
    }

    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault()
            console.log('Search submitted')
            
            const formData = new FormData(e.target)
            const searchTerm = formData.get('q')?.toLowerCase() || ''
            const category = formData.get('category') || ''
            
            let filtered = campaigns
            
            if (searchTerm) {
                filtered = filtered.filter(campaign => 
                    campaign.title.toLowerCase().includes(searchTerm) ||
                    campaign.description.toLowerCase().includes(searchTerm)
                )
            }
            
            if (category) {
                filtered = filtered.filter(campaign => campaign.category === category)
            }
            
            console.log('Filtered results:', filtered.length)
            displayCampaigns(filtered)
        })
    }
}

async function loadCampaigns() {
    console.log('Loading campaigns...')
    showLoading()
    
    try {
        const response = await fetch('http://localhost:3000/campaigns')
        console.log('API Response status:', response.status)
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }
        
        const allCampaigns = await response.json()
        console.log('All campaigns loaded:', allCampaigns.length)
        
        campaigns = allCampaigns.filter(campaign => campaign.isApproved === true)
        console.log('Approved campaigns:', campaigns.length)
        
        campaigns = campaigns.map(campaign => {
            const currentAmount = calculateRaised(campaign.id)
            const daysLeft = calculateDaysLeft(campaign.deadline)
            
            return {
                ...campaign,
                currentAmount,
                daysLeft,
                progressPercent: Math.round((currentAmount / campaign.goal) * 100)
            }
        })
        
        displayCampaigns(campaigns)
        
    } catch (error) {
        console.error('Error loading campaigns:', error)
        hideLoading()
        
        if (campaignsGrid) {
            campaignsGrid.innerHTML = `
                <div style="text-align: center; padding: 3rem; background: white; border-radius: 10px;">
                    <h3 style="color: #dc3545; margin-bottom: 1rem;">Failed to load campaigns</h3>
                    <p style="color: #6c757d; margin-bottom: 1rem;">Error: ${error.message}</p>
                    <p style="color: #6c757d; margin-bottom: 1.5rem;">Make sure the server is running:</p>
                    <div style="background: #f8f9fa; padding: 1rem; border-radius: 5px; margin: 1rem 0; font-family: monospace;">
                        node server.js
                    </div>
                    <button onclick="loadCampaigns()" style="background: #007bff; color: white; border: none; padding: 12px 24px; border-radius: 5px; cursor: pointer;">
                        Try Again
                    </button>
                </div>
            `
        }
    }
}

function displayCampaigns(campaignsList) {
    console.log('Displaying campaigns:', campaignsList.length)
    
    if (!campaignsGrid) {
        console.error('Campaigns grid element not found!')
        return
    }
    
    hideLoading()
    
    if (campaignsList.length === 0) {
        showEmpty()
        return
    }
    
    hideEmpty()
    
    const html = campaignsList.map(campaign => `
        <div class="campaign-card">
            ${campaign.image ? 
                `<img src="${campaign.image}" 
                      alt="${escapeHtml(campaign.title)}" 
                      loading="lazy"
                      onerror="this.style.display='none'">` : 
                '<div class="no-image-placeholder">No Image Available</div>'
            }
            
            <h3>${escapeHtml(campaign.title)}</h3>
            <p>${escapeHtml(campaign.description.substring(0, 150))}${campaign.description.length > 150 ? '...' : ''}</p>
            
            <div class="campaign-meta">
                <span>Category: ${campaign.category || 'General'}</span>
                <span>Goal: $${campaign.goal.toLocaleString()}</span>
            </div>
            
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${Math.min(campaign.progressPercent, 100)}%"></div>
            </div>
            
            <div class="campaign-meta">
                <span>$${campaign.currentAmount.toLocaleString()} raised (${campaign.progressPercent}%)</span>
                <span>${campaign.daysLeft > 0 ? campaign.daysLeft + ' days left' : 'Expired'}</span>
            </div>
            
            <div class="campaign-actions">
                <button onclick="pledgeToCampaign('${campaign.id}')" ${campaign.daysLeft <= 0 ? 'disabled' : ''} class="btn-success">
                    Support
                </button>
                <button onclick="viewCampaign('${campaign.id}')" class="btn-secondary">
                    View Details
                </button>
            </div>
        </div>
    `).join('')
    
    campaignsGrid.innerHTML = html
    console.log('Campaigns displayed successfully')
}

function pledgeToCampaign(campaignId) {
    console.log('Pledge to campaign:', campaignId)
    
    if (!currentUser) {
        alert('Please login first!')
        PathHelper.goToPage('login.html')
        return
    }
    
    PathHelper.goToPageWithParams('support.html', { campaign: campaignId })
}

function viewCampaign(campaignId) {
    console.log('View campaign:', campaignId)
    PathHelper.goToPageWithParams('campaign-details.html', { id: campaignId })
}

function calculateRaised(campaignId) {
    const amounts = {
        '1': 12500,
        '2': 8750,
        '3': 4200
    }
    return amounts[campaignId] || Math.floor(Math.random() * 5000)
}

function calculateDaysLeft(deadline) {
    if (!deadline) return 0
    
    const today = new Date()
    const endDate = new Date(deadline)
    const timeDiff = endDate - today
    const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24))
    return Math.max(0, daysLeft)
}

function escapeHtml(text) {
    if (!text) return ''
    const div = document.createElement('div')
    div.textContent = text
    return div.innerHTML
}

function showLoading() {
    console.log('Showing loading...')
    if (loadingDiv) loadingDiv.style.display = 'block'
    if (campaignsGrid) campaignsGrid.style.display = 'none'
    if (emptyDiv) emptyDiv.style.display = 'none'
}

function hideLoading() {
    console.log('Hiding loading...')
    if (loadingDiv) loadingDiv.style.display = 'none'  
    if (campaignsGrid) campaignsGrid.style.display = 'grid'
}

function showEmpty() {
    console.log('Showing empty state...')
    if (emptyDiv) emptyDiv.style.display = 'block'
    if (campaignsGrid) campaignsGrid.style.display = 'none'
}

function hideEmpty() {
    if (emptyDiv) emptyDiv.style.display = 'none'
    if (campaignsGrid) campaignsGrid.style.display = 'grid'
}

console.log('CrowdFund App initialized')
