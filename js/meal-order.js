// MealDB API endpoint
const API_URL = 'https://www.themealdb.com/api/json/v1/1';

// State management using sessionStorage instead of localStorage
let currentOrders = [];
let allAvailableMeals = [];
let lastOrderNumber = 0;

// Initialize on page load
document.addEventListener('DOMContentLoaded', initialize);

// Event Listeners
const filterInput = document.getElementById('filterInput');
if (filterInput) {
    filterInput.addEventListener('input', handleFilterChange);
    filterInput.addEventListener('click', handleSearchClick);
}

// Cart modal handling
const cartIcon = document.getElementById('cartIcon');
const cartModal = document.getElementById('cartModal');
const closeModalButtons = document.querySelectorAll('.close-modal');

if (cartIcon) {
    cartIcon.addEventListener('click', showCartModal);
}

if (closeModalButtons) {
    closeModalButtons.forEach(button => {
        button.addEventListener('click', hideModal);
    });
}

// Close modals if clicking outside
window.addEventListener('click', (event) => {
    if (event.target.classList.contains('modal')) {
        hideModal();
    }
});

// Helper Functions
function hideModal() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
}

function showCartModal() {
    if (cartModal) {
        cartModal.style.display = 'block';
        displayOrders();
    }
}

function showError(message) {
    const errorMessage = document.getElementById('errorMessage');
    if (errorMessage) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 3000);
    }
}

function showSuccess(message) {
    const successMessage = document.getElementById('successMessage');
    if (successMessage) {
        successMessage.textContent = message;
        successMessage.style.display = 'block';
        setTimeout(() => {
            successMessage.style.display = 'none';
        }, 3000);
    }
}

// Initialize the application
async function initialize() {
    try {
        // Load orders from sessionStorage
        loadSavedOrders();
        
        // Load last order number from sessionStorage
        const savedOrderNumber = sessionStorage.getItem('lastOrderNumber');
        if (savedOrderNumber) {
            lastOrderNumber = parseInt(savedOrderNumber);
        }

        // Prompt user for main ingredient with suggestions
        const ingredient = prompt('Please select a meal category:\n\nAvailable categories:\n- Chicken\n- Beef\n- Seafood\n- Vegetarian');
        if (!ingredient) {
            showError('Please select a meal category.');
            return;
        }

        // Fetch meals by category instead of ingredient for better results
        const response = await fetch(`${API_URL}/filter.php?c=${ingredient}`);
        const data = await response.json();

        if (!data.meals) {
            showError('No meals found with that ingredient. Please try another ingredient.');
            return;
        }

        // Process and store the meals
        allAvailableMeals = data.meals.map(meal => ({
            ...meal,
            price: generatePrice(),
            ingredient: ingredient
        }));

        // Display the meals
        displayMeals(allAvailableMeals);

        // Display incomplete orders using prompt
        displayIncompleteOrdersWithPrompt();
    } catch (error) {
        showError('Failed to fetch meals. Please try again later.');
        console.error('Initialization error:', error);
    }
}

// Display meals in the grid
function displayMeals(meals) {
    const mealsList = document.getElementById('mealsList');
    if (!mealsList) return;

    if (!meals || meals.length === 0) {
        mealsList.innerHTML = '<p class="no-results">No meals found.</p>';
        return;
    }

    mealsList.innerHTML = meals.map(meal => `
        <div class="meal-card" onclick="addToCart('${meal.idMeal}', '${meal.strMeal.replace(/'/g, "\\'")}', ${meal.price})">
            <img src="${meal.strMealThumb}" alt="${meal.strMeal}" onerror="this.src='images/placeholder.jpg'">
            <div class="meal-card-content">
                <h3>${meal.strMeal}</h3>
                <p class="meal-ingredient">Main Ingredient: ${meal.ingredient}</p>
                <p class="meal-price">R${meal.price}</p>
            </div>
        </div>
    `).join('');
}

// Handle search input click
async function handleSearchClick(event) {
    event.preventDefault();
    const ingredient = prompt('Please select a meal category:\n\nAvailable categories:\n- Chicken\n- Beef\n- Seafood\n- Vegetarian');
    if (ingredient) {
        filterInput.value = ingredient;
        await handleFilterChange();
    }
}

// Filter meals by ingredient
async function handleFilterChange() {
    const filterText = filterInput.value.toLowerCase().trim();
    if (!filterText) {
        const mealsList = document.getElementById('mealsList');
        if (mealsList) {
            mealsList.innerHTML = '<p class="no-results">Enter an ingredient to search for meals.</p>';
        }
        return;
    }

    try {
        // Use category search instead of ingredient search
        const response = await fetch(`${API_URL}/filter.php?c=${filterText}`);
        const data = await response.json();

        if (!data.meals) {
            showError('No meals found with that ingredient. Please try another ingredient.');
            const mealsList = document.getElementById('mealsList');
            if (mealsList) {
                mealsList.innerHTML = '<p class="no-results">No meals found. Try another ingredient like Chicken, Beef, Seafood, or Vegetarian.</p>';
            }
            return;
        }

        allAvailableMeals = data.meals.map(meal => ({
            ...meal,
            price: generatePrice(),
            ingredient: filterText
        }));

        displayMeals(allAvailableMeals);
    } catch (error) {
        showError('Failed to fetch meals. Please try again later.');
        console.error('Search error:', error);
    }
}

// Generate random price between 45 and 120
function generatePrice() {
    return (Math.random() * (120 - 45) + 45).toFixed(2);
}

// Cart and Order Management
function addToCart(mealId, mealName, mealPrice) {
    try {
        if (!mealId || !mealName || typeof mealPrice !== 'string' && typeof mealPrice !== 'number') {
            throw new Error('Invalid meal data provided');
        }

        // Add random meal if it's the first item
        if (currentOrders.length === 0) {
            const availableMeals = allAvailableMeals.filter(meal => meal.idMeal !== mealId);
            if (availableMeals.length > 0) {
                const randomIndex = Math.floor(Math.random() * availableMeals.length);
                const randomMeal = availableMeals[randomIndex];
                if (!randomMeal || !randomMeal.idMeal || !randomMeal.strMeal || !randomMeal.price) {
                    throw new Error('Invalid random meal data');
                }
                currentOrders.push({
                    id: randomMeal.idMeal,
                    name: randomMeal.strMeal,
                    price: parseFloat(randomMeal.price),
                    quantity: 1,
                    isRandom: true
                });
                showSuccess('A random meal has been added to your cart!');
            }
        }

        // Validate price
        const parsedPrice = parseFloat(mealPrice);
        if (isNaN(parsedPrice) || parsedPrice <= 0) {
            throw new Error('Invalid meal price');
        }

        // Add selected meal
        const existingMeal = currentOrders.find(order => order.id === mealId);
        if (existingMeal) {
            existingMeal.quantity += 1;
        } else {
            currentOrders.push({
                id: mealId,
                name: mealName,
                price: parsedPrice,
                quantity: 1,
                isRandom: false
            });
        }

        sessionStorage.setItem('currentOrders', JSON.stringify(currentOrders));
        displayOrders();
        showSuccess(`${mealName} added to cart!`);
        updateCartBadge();
    } catch (error) {
        console.error('Error adding to cart:', error);
        showError('Failed to add item to cart. Please try again.');
    }
}

function displayOrders() {
    const cartItemsList = document.getElementById('cartItemsList');
    const cartTotalAmount = document.getElementById('cartTotalAmount');
    const checkoutButton = document.querySelector('.checkout-button');
    
    if (!cartItemsList || !cartTotalAmount || !checkoutButton) {
        console.error('Required cart elements not found');
        return;
    }

    if (currentOrders.length === 0) {
        cartItemsList.innerHTML = '<p class="empty-cart-message">Your cart is empty.</p>';
        cartTotalAmount.textContent = '0.00';
        checkoutButton.disabled = true;
        checkoutButton.style.opacity = '0.5';
        return;
    }

    try {
        cartItemsList.innerHTML = currentOrders.map(order => {
            if (!order || typeof order.price !== 'number' || typeof order.quantity !== 'number') {
                throw new Error('Invalid order data structure');
            }
            return `
                <div class="order-card cart-item">
                    <h3>${order.name} ${order.isRandom ? '(Random Selection)' : ''}</h3>
                    <div class="cart-item-details">
                        <p>Price: R${order.price.toFixed(2)}</p>
                        <p>Quantity: ${order.quantity}</p>
                        <p>Total: R${(order.price * order.quantity).toFixed(2)}</p>
                    </div>
                    <button class="remove-item-button" onclick="removeFromCart('${order.id}')">
                        <i class="fas fa-trash-alt"></i> Remove
                    </button>
                </div>
            `;
        }).join('');

        const totalAmount = currentOrders.reduce((total, order) => {
            if (!order || typeof order.price !== 'number' || typeof order.quantity !== 'number') {
                throw new Error('Invalid order data for total calculation');
            }
            return total + (order.price * order.quantity);
        }, 0);

        cartTotalAmount.textContent = totalAmount.toFixed(2);
        checkoutButton.disabled = false;
        checkoutButton.style.opacity = '1';
    } catch (error) {
        console.error('Error displaying orders:', error);
        showError('There was an error displaying your cart. Please try refreshing the page.');
        cartItemsList.innerHTML = '<p class="empty-cart-message">Error loading cart items</p>';
        cartTotalAmount.textContent = '0.00';
        checkoutButton.disabled = true;
        checkoutButton.style.opacity = '0.5';
    }
}

function removeFromCart(mealId) {
    try {
        if (!mealId) {
            throw new Error('No meal ID provided for removal');
        }

        const index = currentOrders.findIndex(order => order.id === mealId);
        if (index === -1) {
            throw new Error('Item not found in cart');
        }

        currentOrders[index].quantity -= 1;
        if (currentOrders[index].quantity <= 0) {
            currentOrders.splice(index, 1);
        }

        sessionStorage.setItem('currentOrders', JSON.stringify(currentOrders));
        displayOrders();
        updateCartBadge();
        showSuccess('Item removed from cart');
    } catch (error) {
        console.error('Error removing from cart:', error);
        showError('Failed to remove item from cart. Please try again.');
    }
}

function updateCartBadge() {
    const cartBadge = document.getElementById('cartBadge');
    if (!cartBadge) return;

    const totalItems = currentOrders.reduce((sum, item) => sum + item.quantity, 0);
    cartBadge.textContent = totalItems;
    cartBadge.style.display = totalItems > 0 ? 'inline-block' : 'none';
}

function loadSavedOrders() {
    const savedOrders = sessionStorage.getItem('currentOrders');
    if (savedOrders) {
        currentOrders = JSON.parse(savedOrders);
        displayOrders();
        updateCartBadge();
    }
}

// Process Order
function processOrder() {
    if (currentOrders.length === 0) {
        showError('Your cart is empty!');
        return;
    }

    // Generate unique order number
    lastOrderNumber++;
    sessionStorage.setItem('lastOrderNumber', lastOrderNumber.toString());

    // Create order description
    const orderItems = currentOrders.map(item => 
        `${item.quantity}x ${item.name}${item.isRandom ? ' (Random)' : ''}`
    ).join(', ');

    // Create order object
    const order = {
        orderNumber: lastOrderNumber,
        items: [...currentOrders],
        status: 'pending',
        timestamp: new Date().toISOString(),
        description: `Order includes: ${orderItems}`
    };

    // Save order to sessionStorage
    const orders = JSON.parse(sessionStorage.getItem('orders') || '[]');
    orders.push(order);
    sessionStorage.setItem('orders', JSON.stringify(orders));

    // Clear cart
    currentOrders = [];
    sessionStorage.setItem('currentOrders', JSON.stringify(currentOrders));

    // Update display
    displayOrders();
    updateCartBadge();
    showSuccess(`Order #${lastOrderNumber} has been placed successfully!`);
    hideModal();

    // Show order status prompt
    setTimeout(() => {
        const statusUpdate = prompt(`Do you want to update the status of Order #${lastOrderNumber}?\nEnter 'completed' to mark as complete, or press Cancel to keep as pending:`);
        if (statusUpdate && statusUpdate.toLowerCase() === 'completed') {
            updateOrderStatusWithPrompt(lastOrderNumber);
        }
    }, 500);
}

// Update order status using prompt
function updateOrderStatusWithPrompt(specificOrderNumber = null) {
    const orderNumber = specificOrderNumber || parseInt(prompt('Enter the order number to update:'));
    if (!orderNumber) return;

    const orders = JSON.parse(sessionStorage.getItem('orders') || '[]');
    const orderIndex = orders.findIndex(order => order.orderNumber === orderNumber);

    if (orderIndex === -1) {
        alert('Order not found');
        return;
    }

    orders[orderIndex].status = 'completed';
    sessionStorage.setItem('orders', JSON.stringify(orders));
    alert(`Order #${orderNumber} has been marked as completed`);
}

// Display incomplete orders using prompt
function displayIncompleteOrdersWithPrompt() {
    const orders = JSON.parse(sessionStorage.getItem('orders') || '[]');
    const incompleteOrders = orders.filter(order => order.status === 'pending');
    
    if (incompleteOrders.length > 0) {
        const orderList = incompleteOrders.map(order => 
            `Order #${order.orderNumber} - ${order.description} (Status: ${order.status})`
        ).join('\n');
        
        prompt('Incomplete Orders:\n\n' + orderList);
    }
}

// Add some basic styling for the remove button and cart item layout
const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = `
.cart-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    padding-bottom: 10px;
    border-bottom: 1px solid #eee;
}
.cart-item-details {
    flex-grow: 1;
    margin-right: 15px;
}
.cart-item h3 {
    margin-bottom: 5px;
}
.remove-item-button {
    background-color: var(--error-color);
    color: white;
    border: none;
    padding: 5px 10px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.9rem;
}
.remove-item-button:hover {
    background-color: darkred;
}
`;
document.head.appendChild(styleSheet); 