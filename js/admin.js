console.log('Admin panel loaded')

let currentUser = null

document.addEventListener('DOMContentLoaded', function() {
    loadCurrentUser()
    checkAdminAccess()
    setupAdminPanel()
    loadUsersManagement()
})

function loadCurrentUser() {
    try {
        const userStr = localStorage.getItem('user')
        if (userStr && userStr !== 'null') {
            currentUser = JSON.parse(userStr)
            document.getElementById('adminUser').textContent = currentUser.name
            updateAuthUI()
        }
    } catch (error) {
        currentUser = null
    }
}

function updateAuthUI() {
    const myCampaignsLink = document.getElementById('myCampaignsLink')
    
    if (myCampaignsLink && currentUser) {
        myCampaignsLink.style.display = 'inline'
        myCampaignsLink.href = PathHelper.getPage('my-campaigns.html')
    }
}

function checkAdminAccess() {
    if (!currentUser || currentUser.role !== 'admin') {
        alert('Access denied! Admin privileges required.')
        PathHelper.goToPage('index.html')
        return
    }
}

function setupAdminPanel() {
    document.getElementById('usersTab').addEventListener('click', () => switchTab('users'))
    document.getElementById('campaignsTab').addEventListener('click', () => switchTab('campaigns'))
    document.getElementById('pledgesTab').addEventListener('click', () => switchTab('pledges'))
    
    document.getElementById('logoutBtn').addEventListener('click', function() {
        localStorage.removeItem('user')
        alert('Logged out successfully!')
        PathHelper.goToPage('index.html')
    })
}

function switchTab(tab) {
    document.querySelectorAll('.admin-tabs button').forEach(btn => btn.classList.remove('active'))
    document.getElementById(`${tab}Tab`).classList.add('active')
    
    if (tab === 'users') loadUsersManagement()
    else if (tab === 'campaigns') loadCampaignsApproval()
    else if (tab === 'pledges') loadPledgesOverview()
}

async function loadUsersManagement() {
    showLoading()
    try {
        const response = await fetch('http://localhost:3000/users')
        const users = await response.json()
        
        displayUsersManagement(users)
    } catch (error) {
        console.error('Error loading users:', error)
        showError('Failed to load users')
    } finally {
        hideLoading()
    }
}

function displayUsersManagement(users) {
    const content = document.getElementById('adminContent')
    
    const activeUsers = users.filter(u => u.isActive !== false).length
    const bannedUsers = users.filter(u => u.isActive === false).length
    const adminUsers = users.filter(u => u.role === 'admin').length
    
    content.innerHTML = `
        <div class="admin-section">
            <div class="section-header">
                <h2>Users Management</h2>
                <div class="stats-bar">
                    <div class="stat-item">
                        <span class="stat-number">${activeUsers}</span>
                        <span class="stat-label">Active</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">${bannedUsers}</span>
                        <span class="stat-label">Banned</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">${adminUsers}</span>
                        <span class="stat-label">Admins</span>
                    </div>
                </div>
            </div>
            
            <div class="data-table-container">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Joined</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${users.map(user => `
                            <tr class="${user.isActive === false ? 'banned-row' : ''}">
                                <td>#${user.id}</td>
                                <td>
                                    <div class="user-info">
                                        <span class="user-name">${user.name}</span>
                                        ${user.role === 'admin' ? '<span class="admin-badge">Admin</span>' : ''}
                                    </div>
                                </td>
                                <td>${user.email}</td>
                                <td>
                                    <span class="role-badge ${user.role}">${user.role}</span>
                                </td>
                                <td>
                                    <span class="status-badge ${user.isActive !== false ? 'active' : 'banned'}">
                                        ${user.isActive !== false ? 'Active' : 'Banned'}
                                    </span>
                                </td>
                                <td>${formatDate(user.createdAt)}</td>
                                <td class="actions-cell">
                                    ${user.id == currentUser.id ? `
                                        <span class="admin-protected" title="You cannot manage yourself">You (Current Admin)</span>
                                    ` : `
                                        <button class="btn-action ${user.isActive !== false ? 'btn-danger' : 'btn-success'}" 
                                                onclick="toggleUserStatus('${user.id}', ${user.isActive !== false})"
                                                title="${user.isActive !== false ? 'Ban this user' : 'Unban this user'}">
                                            ${user.isActive !== false ? 'Ban User' : 'Unban User'}
                                        </button>
                                    `}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `
}

async function loadCampaignsApproval() {
    showLoading()
    try {
        const response = await fetch('http://localhost:3000/campaigns')
        const campaigns = await response.json()
        
        displayCampaignsApproval(campaigns)
    } catch (error) {
        console.error('Error loading campaigns:', error)
        showError('Failed to load campaigns')
    } finally {
        hideLoading()
    }
}

function displayCampaignsApproval(campaigns) {
    const content = document.getElementById('adminContent')
    
    const pendingCampaigns = campaigns.filter(c => !c.isApproved).length
    const approvedCampaigns = campaigns.filter(c => c.isApproved).length
    const totalGoal = campaigns.reduce((sum, c) => sum + (c.goal || 0), 0)
    
    content.innerHTML = `
        <div class="admin-section">
            <div class="section-header">
                <h2>Campaigns Approval</h2>
                <div class="stats-bar">
                    <div class="stat-item">
                        <span class="stat-number">${pendingCampaigns}</span>
                        <span class="stat-label">Pending</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">${approvedCampaigns}</span>
                        <span class="stat-label">Approved</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">$${(totalGoal / 1000).toFixed(0)}K</span>
                        <span class="stat-label">Total Goals</span>
                    </div>
                </div>
            </div>
            
            <div class="campaigns-approval-grid">
                ${campaigns.map(campaign => `
                    <div class="campaign-approval-card ${campaign.isApproved ? 'approved' : 'pending'}">
                        <div class="campaign-status">
                            ${campaign.isApproved ? 
                                '<span class="status-approved">Approved</span>' : 
                                '<span class="status-pending">Pending Approval</span>'
                            }
                        </div>
                        
                        <div class="campaign-preview">
                            ${campaign.image ? `<img src="${campaign.image}" alt="${campaign.title}">` : '<div class="no-image">No Image</div>'}
                        </div>
                        
                        <div class="campaign-details">
                            <h3>${campaign.title}</h3>
                            <p class="campaign-category">${campaign.category}</p>
                            <p class="campaign-description">${campaign.description.substring(0, 100)}...</p>
                            
                            <div class="campaign-meta">
                                <div class="meta-item">
                                    <span>Goal:</span>
                                    <strong>$${campaign.goal.toLocaleString()}</strong>
                                </div>
                                <div class="meta-item">
                                    <span>Creator:</span>
                                    <strong>User #${campaign.creatorId}</strong>
                                </div>
                                <div class="meta-item">
                                    <span>Deadline:</span>
                                    <strong>${formatDate(campaign.deadline)}</strong>
                                </div>
                                <div class="meta-item">
                                    <span>Created:</span>
                                    <strong>${formatDate(campaign.createdAt)}</strong>
                                </div>
                            </div>
                            
                            ${campaign.rewards && campaign.rewards.length > 0 ? `
                                <div class="rewards-preview">
                                    <h4>Rewards (${campaign.rewards.length}):</h4>
                                    <div class="rewards-list">
                                        ${campaign.rewards.slice(0, 2).map(reward => `
                                            <div class="reward-preview">
                                                <span class="reward-amount">$${reward.amount}</span>
                                                <span class="reward-title">${reward.title}</span>
                                            </div>
                                        `).join('')}
                                        ${campaign.rewards.length > 2 ? `<div class="more-rewards">+${campaign.rewards.length - 2} more</div>` : ''}
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                        
                        <div class="campaign-actions">
                            <button class="btn-view" onclick="window.open('campaign-details.html?id=${campaign.id}', '_blank')">
                                Preview
                            </button>
                            <button class="btn-action ${campaign.isApproved ? 'btn-reject' : 'btn-approve'}" 
                                    onclick="toggleCampaignApproval('${campaign.id}', ${!campaign.isApproved})">
                                ${campaign.isApproved ? 'Reject' : 'Approve'}
                            </button>
                            <button class="btn-delete" onclick="deleteCampaign('${campaign.id}', '${campaign.title}')">
                                Delete
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `
}

async function loadPledgesOverview() {
    showLoading()
    try {
        const [pledgesResponse, campaignsResponse, usersResponse] = await Promise.all([
            fetch('http://localhost:3000/pledges'),
            fetch('http://localhost:3000/campaigns'),
            fetch('http://localhost:3000/users')
        ])
        
        const pledges = await pledgesResponse.json()
        const campaigns = await campaignsResponse.json()
        const users = await usersResponse.json()
        
        displayPledgesOverview(pledges, campaigns, users)
    } catch (error) {
        console.error('Error loading pledges:', error)
        showError('Failed to load pledges')
    } finally {
        hideLoading()
    }
}

function displayPledgesOverview(pledges, campaigns, users) {
    const content = document.getElementById('adminContent')
    
    const totalAmount = pledges.reduce((sum, p) => sum + (p.amount || 0), 0)
    const uniqueBackers = new Set(pledges.map(p => p.userId)).size
    const averagePledge = pledges.length > 0 ? totalAmount / pledges.length : 0
    
    content.innerHTML = `
        <div class="admin-section">
            <div class="section-header">
                <h2>Pledges Overview</h2>
                <div class="stats-bar">
                    <div class="stat-item">
                        <span class="stat-number">$${totalAmount.toLocaleString()}</span>
                        <span class="stat-label">Total Pledged</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">${uniqueBackers}</span>
                        <span class="stat-label">Unique Backers</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">$${averagePledge.toFixed(0)}</span>
                        <span class="stat-label">Average Pledge</span>
                    </div>
                </div>
            </div>
            
            <div class="data-table-container">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Campaign</th>
                            <th>Backer</th>
                            <th>Amount</th>
                            <th>Reward</th>
                            <th>Payment Method</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${pledges.map(pledge => {
                            const campaign = campaigns.find(c => c.id == pledge.campaignId)
                            const user = users.find(u => u.id == pledge.userId)
                            const reward = campaign?.rewards?.find(r => r.id == pledge.rewardId)
                            
                            return `
                                <tr>
                                    <td>#${pledge.id}</td>
                                    <td>
                                        <div class="campaign-info">
                                            <span class="campaign-title">${campaign?.title || 'Unknown Campaign'}</span>
                                            <span class="campaign-id">Campaign #${pledge.campaignId}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <div class="user-info">
                                            <span class="user-name">${user?.name || 'Unknown User'}</span>
                                            <span class="user-email">${user?.email || ''}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <span class="amount-value">$${pledge.amount.toLocaleString()}</span>
                                    </td>
                                    <td>
                                        ${reward ? 
                                            `<div class="reward-info">
                                                <span class="reward-title">${reward.title}</span>
                                                <span class="reward-amount">$${reward.amount}+</span>
                                            </div>` : 
                                            '<span class="no-reward">No reward</span>'
                                        }
                                    </td>
                                    <td>
                                        <span class="payment-method">
                                            ${pledge.paymentMethod === 'credit-card' ? 'Card' : 
                                              pledge.paymentMethod === 'paypal' ? 'PayPal' : 
                                              'Card'}
                                        </span>
                                    </td>
                                    <td>${formatDate(pledge.createdAt)}</td>
                                </tr>
                            `
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `
}

async function toggleUserStatus(userId, isCurrentlyActive) {
    // حماية من حظر النفس
    if (userId == currentUser.id) {
        alert('You cannot ban yourself!')
        return
    }
    
    const action = isCurrentlyActive ? 'ban' : 'unban'
    const message = isCurrentlyActive ? 
        'This user will not be able to login anymore.' :
        'This user will be able to login again.'
    
    if (!confirm(`Are you sure you want to ${action} this user?\n\n${message}`)) {
        return
    }
    
    try {
        const response = await fetch(`http://localhost:3000/users/${userId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isActive: !isCurrentlyActive })
        })
        
        if (!response.ok) throw new Error('Failed to update user')
        
        alert(`User ${action}ned successfully!`)
        loadUsersManagement()
    } catch (error) {
        console.error('Error updating user:', error)
        alert(`Failed to ${action} user. Please try again.`)
    }
}

async function toggleCampaignApproval(campaignId, approve) {
    const action = approve ? 'approve' : 'reject'
    const message = approve ? 
        'This will make the campaign visible to all users on the website.' :
        'This will hide the campaign from the website.'
    
    if (!confirm(`Are you sure you want to ${action} this campaign?\n\n${message}`)) {
        return
    }
    
    try {
        const response = await fetch(`http://localhost:3000/campaigns/${campaignId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isApproved: approve })
        })
        
        if (!response.ok) throw new Error('Failed to update campaign')
        
        alert(`Campaign ${action}d successfully! ${approve ? 'It is now visible on the website.' : 'It has been hidden from the website.'}`)
        loadCampaignsApproval()
    } catch (error) {
        console.error('Error updating campaign:', error)
        alert(`Failed to ${action} campaign. Please try again.`)
    }
}

async function deleteCampaign(campaignId, campaignTitle) {
    if (!confirm(`Are you sure you want to permanently delete "${campaignTitle}"?\n\nThis action cannot be undone and will remove it from the website!`)) {
        return
    }
    
    try {
        const response = await fetch(`http://localhost:3000/campaigns/${campaignId}`, {
            method: 'DELETE'
        })
        
        if (!response.ok) throw new Error('Failed to delete campaign')
        
        alert('Campaign deleted successfully! It has been removed from the website.')
        loadCampaignsApproval()
    } catch (error) {
        console.error('Error deleting campaign:', error)
        alert('Failed to delete campaign. Please try again.')
    }
}

function formatDate(dateString) {
    if (!dateString) return 'N/A'
    try {
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        })
    } catch {
        return 'Invalid Date'
    }
}

function showLoading() {
    document.getElementById('loading').style.display = 'block'
    document.getElementById('adminContent').style.display = 'none'
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none'
    document.getElementById('adminContent').style.display = 'block'
}

function showError(message) {
    hideLoading()
    document.getElementById('adminContent').innerHTML = `
        <div class="error-state">
            <h3>Error</h3>
            <p>${message}</p>
            <button onclick="location.reload()">Retry</button>
        </div>
    `
}

window.toggleUserStatus = toggleUserStatus
window.toggleCampaignApproval = toggleCampaignApproval
window.deleteCampaign = deleteCampaign
