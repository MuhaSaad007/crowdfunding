console.log('Login page loaded')

const loginTab = document.getElementById('loginTab')
const registerTab = document.getElementById('registerTab')
const loginForm = document.getElementById('loginForm')
const registerForm = document.getElementById('registerForm')
const loginFormEl = document.getElementById('loginFormEl')
const registerFormEl = document.getElementById('registerFormEl')
const message = document.getElementById('message')

document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners()
})

function setupEventListeners() {
    if (loginTab) {
        loginTab.addEventListener('click', () => showTab('login'))
    }
    if (registerTab) {
        registerTab.addEventListener('click', () => showTab('register'))
    }

    if (loginFormEl) {
        loginFormEl.addEventListener('submit', handleLogin)
    }
    if (registerFormEl) {
        registerFormEl.addEventListener('submit', handleRegister)
    }
}

function showTab(tab) {
    console.log('Switching to tab:', tab)
    
    if (tab === 'login') {
        if (loginTab) loginTab.classList.add('active')
        if (registerTab) registerTab.classList.remove('active')
        if (loginForm) loginForm.style.display = 'block'
        if (registerForm) registerForm.style.display = 'none'
    } else {
        if (registerTab) registerTab.classList.add('active')
        if (loginTab) loginTab.classList.remove('active')
        if (registerForm) registerForm.style.display = 'block'
        if (loginForm) loginForm.style.display = 'none'
    }
    hideMessage()
}

async function handleLogin(e) {
    e.preventDefault()
    console.log('Login attempt...')
    
    const formData = new FormData(e.target)
    const email = formData.get('email')?.trim()
    const password = formData.get('password')
    
    if (!email || !password) {
        showMessage('Please fill in all fields', 'error')
        return
    }

    try {
        showMessage('Signing you in...', 'info')
        
        const response = await fetch(`http://localhost:3000/users?email=${encodeURIComponent(email)}`)
        const users = await response.json()
        
        const user = users.find(u => u.email === email && u.password === password)
        
        if (!user) {
            throw new Error('Invalid email or password')
        }
        
        if (user.isActive === false) {
            throw new Error('Your account has been banned. Please contact support.')
        }
        
        const cleanUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || 'user',
            isActive: user.isActive !== false
        }
        
        localStorage.setItem('user', JSON.stringify(cleanUser))
        console.log('Login successful:', cleanUser.name, 'Role:', cleanUser.role)
        
        showMessage('Login successful! Welcome back!', 'success')
        
        const urlParams = new URLSearchParams(window.location.search)
        const redirectUrl = urlParams.get('redirect')
        
        setTimeout(() => {
            if (redirectUrl) {
                window.location.href = redirectUrl
            } else {
                if (PathHelper.isInHtmlFolder()) {
                    window.location.href = 'index.html'
                } else {
                    window.location.href = 'html/index.html'
                }
            }
        }, 1500)
        
    } catch (error) {
        console.error('Login failed:', error)
        showMessage(error.message, 'error')
    }
}

async function handleRegister(e) {
    e.preventDefault()
    console.log('Registration attempt...')
    
    const formData = new FormData(e.target)
    const name = formData.get('name')?.trim()
    const email = formData.get('email')?.trim()
    const password = formData.get('password')
    const role = formData.get('role') || 'user'
    
    if (!name || !email || !password) {
        showMessage('Please fill in all fields', 'error')
        return
    }
    
    if (password.length < 6) {
        showMessage('Password must be at least 6 characters', 'error')
        return
    }

    if (!isValidEmail(email)) {
        showMessage('Please enter a valid email address', 'error')
        return
    }

    try {
        showMessage('Creating your account...', 'info')
        
        const response = await fetch('http://localhost:3000/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: name,
                email: email.toLowerCase(),
                password: password,
                role: role,
                isActive: true,
                createdAt: new Date().toISOString()
            })
        })
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}))
            throw new Error(errorData.error || 'Registration failed')
        }
        
        const newUser = await response.json()
        console.log('Registration successful:', newUser.name)
        
        showMessage(`Account created successfully! Welcome ${name}!`, 'success')
        
        e.target.reset()
        setTimeout(() => {
            showTab('login')
            showMessage('You can now sign in with your new account', 'info')
        }, 2000)
        
    } catch (error) {
        console.error('Registration failed:', error)
        showMessage(error.message, 'error')
    }
}

function fillDemo(type) {
    console.log('Filling demo credentials:', type)
    
    const credentials = {
        user: { email: 'jane@example.com', password: '123456' },
        admin: { email: 'admin@site.com', password: 'admin123' }
    }
    
    const cred = credentials[type]
    if (cred && loginFormEl) {
        const emailInput = loginFormEl.querySelector('input[name="email"]')
        const passwordInput = loginFormEl.querySelector('input[name="password"]')
        
        if (emailInput && passwordInput) {
            emailInput.value = cred.email
            passwordInput.value = cred.password
            showMessage(`${type.toUpperCase()} credentials filled!`, 'info')
        }
    }
}

function showMessage(text, type) {
    if (!message) return
    
    message.textContent = text
    message.className = `message ${type}`
    message.style.display = 'block'
    
    console.log('Message:', text)
    
    if (type === 'success' || type === 'info') {
        setTimeout(() => {
            hideMessage()
        }, 4000)
    }
}

function hideMessage() {
    if (message) {
        message.style.display = 'none'
    }
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
}

window.fillDemo = fillDemo
window.showTab = showTab

console.log('Login page ready')
