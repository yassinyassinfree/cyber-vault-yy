// ══════════════════════════════════════════════════════════════════════════════
// INTEGRATION GUIDE - Widget System v2.0 with Supabase
// ══════════════════════════════════════════════════════════════════════════════

/*
This guide shows you how to integrate the new widget system, clock customizer,
and draggable elements into your existing CipherVault application.

FILES YOU NEED:
  1. widget-manager.js - Main widget system
  2. clock-customizer.js - Multi-user clock customization
  3. draggable-elements.js - Drag-and-drop HTML elements
  4. supabase-migrations.sql - Database schema setup

═══════════════════════════════════════════════════════════════════════════════
STEP 1: SET UP DATABASE TABLES
═══════════════════════════════════════════════════════════════════════════════

1. Go to your Supabase project → SQL Editor
2. Copy the entire content from supabase-migrations.sql
3. Paste it into the SQL Editor and run it
4. This creates:
   - user_widgets table
   - clock_configs table
   - draggable_elements table
   - widget_templates table
   - element_history table

═══════════════════════════════════════════════════════════════════════════════
STEP 2: ADD SCRIPT TAGS TO YOUR HTML FILES
═══════════════════════════════════════════════════════════════════════════════

In the <head> section, add:

<script src="widget-manager.js"></script>
<script src="clock-customizer.js"></script>
<script src="draggable-elements.js"></script>

═══════════════════════════════════════════════════════════════════════════════
STEP 3: INITIALIZE SYSTEMS IN YOUR JAVASCRIPT
═══════════════════════════════════════════════════════════════════════════════

Add this to your main initialization code (after Supabase is ready):

*/

// ───────────────────────────────────────────────────────────────────────────
// EXAMPLE INTEGRATION
// ───────────────────────────────────────────────────────────────────────────

// Get your Supabase client (you already have this)
const sb = supabase; // Your existing Supabase client

// Initialize the widget systems
const widgetManager = new WidgetManager(sb);
const clockCustomizer = new ClockCustomizer(sb);
const draggableElements = new DraggableElements(sb);

// Helper function to get current user
function getCurrentUser() {
    // Use your existing user detection logic
    return localStorage.getItem('currentUser') || 'anonymous';
}

// ─────────────────────────────────────────────────────────────────────────
// EXAMPLE 1: SETUP CLOCK WITH CUSTOMIZATION
// ─────────────────────────────────────────────────────────────────────────

async function setupClock() {
    const userId = getCurrentUser();
    const containerId = 'clock-container'; // Your clock HTML element

    // Initialize the clock customizer
    await clockCustomizer.initialize(userId, containerId);

    // Users can click the clock to customize it
    // The customizer allows changing:
    // - 12/24 hour format
    // - Theme color (green, red, yellow)
    // - Show/hide date
    // - Show/hide seconds
    // - Custom HTML display
}

// ─────────────────────────────────────────────────────────────────────────
// EXAMPLE 2: SETUP WIDGETS FOR A PAGE
// ─────────────────────────────────────────────────────────────────────────

async function setupWidgets(pageId = 'games_hub') {
    const userId = getCurrentUser();
    const containerId = 'widgets-container'; // Your widget container HTML element

    // Load and render all widgets
    await widgetManager.initializeForUser(userId);
    widgetManager.setWidgetContainer(containerId);
    widgetManager.renderWidgets(userId, containerId);
}

// To add a new widget:
async function addWidget(title = 'New Widget') {
    const userId = getCurrentUser();
    const widget = await widgetManager.addNewWidget(userId, title);
    // The widget editor modal will open automatically for editing
}

// ─────────────────────────────────────────────────────────────────────────
// EXAMPLE 3: SETUP DRAGGABLE ELEMENTS ON A PAGE
// ─────────────────────────────────────────────────────────────────────────

async function setupDraggableElements(pageId = 'games_hub') {
    const userId = getCurrentUser();
    const containerId = 'draggable-container'; // Create a div with this ID

    // Initialize and render all draggable elements
    await draggableElements.initialize(userId, pageId, containerId);
}

// To add a new draggable element:
async function addDraggableElement(pageId, htmlContent) {
    const userId = getCurrentUser();
    const element = await draggableElements.addNewElement(userId, pageId, htmlContent);

    if (element) {
        // Re-render to show the new element
        await draggableElements.initialize(userId, pageId, pageId + '-container');
    }
}

// Toggle edit mode (highlights elements in yellow when editing)
function toggleEditMode() {
    const isEditMode = draggableElements.toggleEditMode();
    console.log('Edit mode:', isEditMode);
}

// ─────────────────────────────────────────────────────────────────────────
// EXAMPLE 4: CUSTOMIZE ANOTHER USER'S WIDGETS/CLOCK
// ─────────────────────────────────────────────────────────────────────────

async function customizeOtherUserWidget(targetUserId) {
    // Load widgets for another user
    await widgetManager.loadUserWidgets(targetUserId);

    // Get their widgets
    const userWidgets = widgetManager.getWidgets(targetUserId);

    // Create a widget editor for them
    if (userWidgets.length > 0) {
        // Open the editor for the first widget
        widgetManager.openWidgetEditor(targetUserId, userWidgets[0]);
    } else {
        // Create a new widget for them
        const widget = await widgetManager.addNewWidget(targetUserId, 'Configured for You');
        widgetManager.openWidgetEditor(targetUserId, widget);
    }
}

// Customize another user's clock
async function customizeOtherUserClock(targetUserId) {
    // Load their clock config
    await clockCustomizer.loadClockConfig(targetUserId);

    // Open the clock editor modal with their ID set
    const modal = document.getElementById('clock-editor-modal') || clockCustomizer.ensureEditorModal();
    modal.dataset.targetUserId = targetUserId;
    modal.classList.add('open');
}

// ─────────────────────────────────────────────────────────────────────────
// EXAMPLE 5: HTML FILE STRUCTURE
// ─────────────────────────────────────────────────────────────────────────

/*
In your HTML files, you need to add containers for the systems:

<body>
  <!-- ... existing content ... -->
  
  <!-- CLOCK -->
  <div id="clock-container"></div>
  
  <!-- WIDGETS -->
  <div id="widgets-container"></div>
  
  <!-- DRAGGABLE ELEMENTS -->
  <div id="draggable-container"></div>
  
  <!-- Script loading -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="widget-manager.js"></script>
  <script src="clock-customizer.js"></script>
  <script src="draggable-elements.js"></script>
  
  <script>
    // Initialization code goes here
    // Call setupClock(), setupWidgets(), setupDraggableElements()
  </script>
</body>
*/

// ─────────────────────────────────────────────────────────────────────────
// EXAMPLE 6: COMPLETE PAGE INITIALIZATION
// ─────────────────────────────────────────────────────────────────────────

async function initializePageSystems(pageId) {
    const userId = getCurrentUser();

    try {
        // Setup all systems
        console.log('Initializing systems for user:', userId);

        // Clock setup
        if (document.getElementById('clock-container')) {
            await setupClock();
            console.log('✓ Clock initialized');
        }

        // Widgets setup
        if (document.getElementById('widgets-container')) {
            await setupWidgets(pageId);
            console.log('✓ Widgets initialized');
        }

        // Draggable elements setup
        if (document.getElementById('draggable-container')) {
            await setupDraggableElements(pageId);
            console.log('✓ Draggable elements initialized');
        }

        console.log('✓ All systems ready!');
    } catch (e) {
        console.error('Initialization error:', e);
    }
}

// Call this when the page loads:
// document.addEventListener('DOMContentLoaded', () => initializePageSystems('games_hub'));

// ─────────────────────────────────────────────────────────────────────────
// EXAMPLE 7: ADD BUTTONS TO YOUR UI
// ─────────────────────────────────────────────────────────────────────────

/*
Add buttons to your page for user interactions:

<button onclick="addWidget('My Widget')">➕ ADD WIDGET</button>
<button onclick="addDraggableElement('games_hub', '<div>Custom HTML</div>')">➕ ADD ELEMENT</button>
<button onclick="toggleEditMode()">✏️ EDIT MODE</button>

Or in your navbar:

<div class="navbar-right">
  <button class="nav-link" onclick="addWidget('New Widget')">ADD WIDGET</button>
  <button class="nav-link" onclick="toggleEditMode()">EDIT MODE</button>
</div>
*/

// ═════════════════════════════════════════════════════════════════════════
// KEY FEATURES
// ═════════════════════════════════════════════════════════════════════════

/*
✓ Widget System:
  - Create, edit, delete widgets per user
  - Drag widgets to reposition
  - Add custom HTML to widgets
  - Auto-saves to Supabase on any change
  - Multi-user: customize widgets for other users

✓ Clock Customizer:
  - 12/24 hour format toggle
  - Theme colors (green, red, yellow)
  - Show/hide date and seconds
  - Custom HTML display option
  - Saves per target user (can customize others' clocks)
  - Real-time updates

✓ Draggable Elements:
  - Add custom HTML anywhere on page
  - Drag to reposition (snaps to absolute positioning)
  - Resize width and height
  - Edit HTML content after creation
  - Auto-saves position and size changes
  - All changes persist across login sessions

✓ All Data Persists:
  - Supabase integration for all systems
  - Data saved immediately on change
  - Survives page reloads and browser restarts
  - User-specific or target-user specific storage

═════════════════════════════════════════════════════════════════════════════
DEBUGGING & TROUBLESHOOTING
═════════════════════════════════════════════════════════════════════════════

If widgets/clocks don't appear:
1. Check that Supabase tables are created (run migrations)
2. Verify Supabase client is initialized
3. Check browser console for errors
4. Ensure containers have the correct IDs in HTML

If data doesn't persist:
1. Check that Supabase credentials are correct
2. Verify RLS policies are set up correctly
3. Check user_id is being captured correctly
4. Look at Supabase logs for query errors

To clear all data for testing:
// WARNING: This deletes data!
async function clearAllUserWidgets(userId) {
  if (confirm('Delete all widgets for this user?')) {
    const widgets = widgetManager.getWidgets(userId);
    for (const w of widgets) {
      await widgetManager.deleteWidget(userId, w.id);
    }
  }
}

═════════════════════════════════════════════════════════════════════════════
API REFERENCE
═════════════════════════════════════════════════════════════════════════════

WIDGET MANAGER:
  - new WidgetManager(supabaseClient)
  - .loadUserWidgets(userId)
  - .saveWidget(userId, widget)
  - .deleteWidget(userId, widgetId)
  - .renderWidgets(userId, containerId)
  - .addNewWidget(userId, title)
  - .openWidgetEditor(userId, widget)
  - .getWidgets(userId)

CLOCK CUSTOMIZER:
  - new ClockCustomizer(supabaseClient)
  - .loadClockConfig(targetUserId)
  - .saveClockConfig(targetUserId, config, currentUserId)
  - .renderClock(targetUserId, containerId)
  - .updateClock(targetUserId)
  - .openClockEditor(targetUserId, containerId)
  - .initialize(targetUserId, containerId)

DRAGGABLE ELEMENTS:
  - new DraggableElements(supabaseClient)
  - .loadPageElements(userId, pageId)
  - .saveElement(userId, pageId, element)
  - .deleteElement(userId, pageId, elementId)
  - .renderElements(userId, pageId, containerId)
  - .addNewElement(userId, pageId, htmlContent)
  - .toggleEditMode()
  - .initialize(userId, pageId, containerId)

═════════════════════════════════════════════════════════════════════════════
*/

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { widgetManager, clockCustomizer, draggableElements, getCurrentUser };
}