// DOM Elements
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
const themeToggle = document.querySelector('.theme-toggle');
const html = document.documentElement;

// Theme handling
const currentTheme = localStorage.getItem('theme') || 'light';
html.setAttribute('data-theme', currentTheme);
updateThemeIcon(currentTheme);

themeToggle.addEventListener('click', () => {
    const newTheme = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    const icon = themeToggle.querySelector('i');
    if (theme === 'dark') {
        icon.className = 'fas fa-sun';
    } else {
        icon.className = 'fas fa-moon';
    }
}

// Navbar scroll behavior
const navbar = document.querySelector('.navbar');
let lastScrollY = window.scrollY;
let isScrollingDown = false;

window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;
    
    // Determine scroll direction
    isScrollingDown = currentScrollY > lastScrollY;
    
    // Add/remove classes based on scroll position and direction
    if (currentScrollY > 100) {
        navbar.classList.add('scrolled');
        
        // Only hide navbar when scrolling down and not at the top
        if (isScrollingDown) {
            navbar.classList.add('hidden');
        } else {
            navbar.classList.remove('hidden');
        }
    } else {
        navbar.classList.remove('scrolled');
        navbar.classList.remove('hidden');
    }
    
    lastScrollY = currentScrollY;
});

// Mobile menu toggle
menuToggle?.addEventListener('click', () => {
    navLinks?.classList.toggle('active');
});

// Close mobile menu when clicking outside
document.addEventListener('click', (e) => {
    if (menuToggle && navLinks && !menuToggle.contains(e.target) && !navLinks.contains(e.target)) {
        navLinks.classList.remove('active');
    }
});

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
            // Close mobile menu after clicking
            navLinks?.classList.remove('active');
        }
    });
}); 