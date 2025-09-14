// مساعد لإدارة المسارات
const PathHelper = {
    isInHtmlFolder() {
        return window.location.pathname.includes('/html/')
    },
    
    getBasePath() {
        return this.isInHtmlFolder() ? '' : 'html/'
    },
    
    getPage(pageName) {
        return `${this.getBasePath()}${pageName}`
    },
    
    goToPage(pageName) {
        window.location.href = this.getPage(pageName)
    },
    
    goToPageWithParams(pageName, params) {
        const basePath = this.getBasePath()
        const url = `${basePath}${pageName}`
        const searchParams = new URLSearchParams(params)
        window.location.href = `${url}?${searchParams.toString()}`
    },
    
    updateNavigationLinks() {
        const basePath = this.getBasePath()
        const links = {
            'authLink': 'login.html',
            'createLink': 'create.html', 
            'myCampaignsLink': 'my-campaigns.html',
            'adminLink': 'admin.html'
        }
        
        Object.entries(links).forEach(([id, page]) => {
            const element = document.getElementById(id)
            if (element && element.tagName === 'A') {
                element.href = `${basePath}${page}`
            }
        })
    }
}
