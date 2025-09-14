let currentUser = null
let myCampaigns = []

document.addEventListener('DOMContentLoaded', function() {
    loadCurrentUser()
    checkAuthentication()
    updateAuthUI()
    loadMyCampaigns()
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
        const redirectParam = encodeURIComponent(window.location.href)
        PathHelper.goToPageWithParams('login.html', { redirect: redirectParam })
        return
    }
}

function updateAuthUI() {
    const authLink = document.getElementById('authLink')
    const logoutBtn = document.getElementById('logoutBtn')
    const createLink = document.getElementById('createLink')
    
    if (authLink && currentUser) {
        authLink.textContent = currentUser.name
        authLink.href = '#'
    }
    
    if (createLink) {
        createLink.style.display = 'inline'
        createLink.href = PathHelper.getPage('create.html')
    }
    
    if (logoutBtn && currentUser) {
        logoutBtn.style.display = 'inline'
        logoutBtn.onclick = function() {
            localStorage.removeItem('user')
            PathHelper.goToPage('index.html')
        }
    }
}

async function loadMyCampaigns() {
    try {
        const response = await fetch('http://localhost:3000/campaigns')
        const allCampaigns = await response.json()
        
        myCampaigns = allCampaigns.filter(campaign => campaign.creatorId == currentUser.id)
        
        updateStats()
        displayMyCampaigns()
        
    } catch (error) {
        console.error('Error loading campaigns:', error)
        showError('Failed to load campaigns')
    } finally {
        document.getElementById('loading').style.display = 'none'
    }
}

function updateStats() {
    const total = myCampaigns.length
    const approved = myCampaigns.filter(c => c.isApproved === true).length
    const pending = myCampaigns.filter(c => c.isApproved === false).length
    
    document.getElementById('totalCampaigns').textContent = total
    document.getElementById('approvedCampaigns').textContent = approved
    document.getElementById('pendingCampaigns').textContent = pending
}

function displayMyCampaigns() {
    const campaignsDiv = document.getElementById('myCampaigns')
    const emptyDiv = document.getElementById('empty')
    
    if (myCampaigns.length === 0) {
        emptyDiv.style.display = 'block'
        return
    }
    
    campaignsDiv.style.display = 'grid'
    
    const html = myCampaigns.map(campaign => `
        <div class="campaign-card ${campaign.isApproved ? 'approved' : 'pending'}">
            <div class="campaign-status">
                ${campaign.isApproved ? 
                    '<span class="status-approved">Approved & Live</span>' : 
                    '<span class="status-pending">Pending Approval</span>'
                }
            </div>
            
            ${campaign.image ? 
                `<img src="${campaign.image}" alt="${campaign.title}" loading="lazy">` :
                '<div class="no-image-placeholder">No Image</div>'
            }
            
            <h3>${campaign.title}</h3>
            <p>${campaign.description.substring(0, 100)}...</p>
            
            <div class="campaign-meta">
                <span>Goal: $${campaign.goal.toLocaleString()}</span>
                <span>Category: ${campaign.category}</span>
            </div>
            
            <div class="campaign-meta">
                <span>Created: ${formatDate(campaign.createdAt)}</span>
                <span>Deadline: ${formatDate(campaign.deadline)}</span>
            </div>
            
            <div class="campaign-actions">
                <button onclick="viewCampaign('${campaign.id}')" class="btn-secondary">
                    View Details
                </button>
                ${campaign.isApproved ? `
                    <button onclick="editCampaign('${campaign.id}')" class="btn-primary">
                        Edit Campaign
                    </button>
                ` : `
                    <button disabled class="btn-muted" title="Can't edit until approved">
                        Edit (Pending)
                    </button>
                `}
                <button onclick="deleteCampaign('${campaign.id}', '${campaign.title}')" class="btn-danger">
                    Delete
                </button>
            </div>
        </div>
    `).join('')
    
    campaignsDiv.innerHTML = html
}

function viewCampaign(campaignId) {
    PathHelper.goToPageWithParams('campaign-details.html', { id: campaignId })
}

function editCampaign(campaignId) {
    PathHelper.goToPageWithParams('edit-campaign.html', { id: campaignId })
}

async function deleteCampaign(campaignId, campaignTitle) {
    if (!confirm(`Are you sure you want to delete "${campaignTitle}"?\n\nThis action cannot be undone!`)) {
        return
    }
    
    try {
        const response = await fetch(`http://localhost:3000/campaigns/${campaignId}`, {
            method: 'DELETE'
        })
        
        if (!response.ok) {
            throw new Error('Failed to delete campaign')
        }
        
        alert('Campaign deleted successfully!')
        loadMyCampaigns()
        
    } catch (error) {
        console.error('Error deleting campaign:', error)
        alert('Failed to delete campaign. Please try again.')
    }
}

function formatDate(dateString) {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    })
}

function showError(message) {
    document.getElementById('myCampaigns').innerHTML = `
        <div class="error-message">
            <h3>Error</h3>
            <p>${message}</p>
            <button onclick="loadMyCampaigns()">Try Again</button>
        </div>
    `
}
