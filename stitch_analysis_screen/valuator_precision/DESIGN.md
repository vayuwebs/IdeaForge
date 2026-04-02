# Design System Strategy: The Architectural Intelligence

## 1. Overview & Creative North Star
**Creative North Star: "The Financial Atelier"**

This design system is not a template; it is a curated workspace. It rejects the "boxy" nature of traditional fintech dashboards in favor of an editorial, high-density environment that feels both authoritative and breathable. 

We achieve a premium feel by moving away from structural rigidity (lines and grids) and toward **Tonal Architecture**. The layout should feel like a series of "nested volumes"—where importance is signaled by the depth of the surface and the precision of the typography, rather than the thickness of a border. By blending the utilitarian speed of *Linear* with the bespoke elegance of *Stripe*, we create an interface that feels like a professional tool but moves like a luxury experience.

---

## 2. Colors: Tonal Depth over Structural Lines
The palette is rooted in deep intellectualism—Navy and Accent Blue—supported by a sophisticated scale of neutral surfaces.

### The "No-Line" Rule
**Explicit Instruction:** Do not use 1px solid borders to section content. 
Structure is created through background shifts. A `surface_container_low` card does not need a border when placed on a `surface` background; the delta in HEX value is the boundary. This creates a "seamless" interface that feels more like a physical object and less like a webpage.

### Surface Hierarchy & Nesting
Use the `surface_container` tiers to build depth. 
- **Base Layer:** `surface` (#F7F9FB) for the widest canvas.
- **Content Zones:** `surface_container_low` for secondary information blocks.
- **Focus Elements:** `surface_container_lowest` (#FFFFFF) for the primary data cards to make them "pop" against the background.
- **Navigation:** The Sidebar uses `primary_container` (#1E3A5F) to ground the interface in a position of permanent authority.

### The "Glass & Gradient" Rule
To elevate high-value data (like valuation totals), use a **Glassmorphism** approach:
- Apply `surface_container_lowest` at 80% opacity with a `24px` backdrop-blur. 
- Main CTAs should utilize a subtle **Signature Texture**: a linear gradient from `primary` (#022448) to `secondary` (#0B61A1) at a 135° angle. This adds "soul" and prevents the interface from looking "flat" or "cheap."

---

## 3. Typography: The Editorial Voice
We utilize **Plus Jakarta Sans** exclusively. Because we are limited to weights 400 and 500, we must use **Scale and Tracking** to create hierarchy rather than "Boldness."

- **Display & Headlines (`display-lg` to `headline-sm`):** Use Weight 500. Set letter-spacing to `-0.02em`. This creates a tight, "printed" feel associated with premium financial reports.
- **Body (`body-lg` to `body-md`):** Use Weight 400. Increase line-height to 1.6 for readability in data-rich environments.
- **Labels (`label-md` to `label-sm`):** Use Weight 500 with `0.05em` letter-spacing, often in all-caps for "meta" information. This acts as a visual anchor for the eye.

The typography is the "hero." By using `display-sm` for key metrics and `label-sm` for their descriptors, you create a high-contrast relationship that feels intentional and expert.

---

## 4. Elevation & Depth: Tonal Layering
Traditional shadows are often "dirty." In this system, depth is achieved through light and color.

### The Layering Principle
Think of the UI as layers of fine paper. 
*   **Step 1:** `surface` (Background)
*   **Step 2:** `surface_container_low` (Section Wrapper)
*   **Step 3:** `surface_container_lowest` (Interactive Card)
This 3-tier stack creates natural elevation without a single drop shadow.

### Ambient Shadows
If an element must float (e.g., a Modal or Popover), use a **Shadow Tint**:
- **Value:** `0px 20px 40px rgba(2, 36, 72, 0.08)`
- Note the use of the `primary` color (#022448) at 8% opacity instead of pure black. This mimics natural light reflecting the brand’s navy tones.

### The "Ghost Border" Fallback
In extreme high-density tables where background shifts aren't enough, use a **Ghost Border**: `outline_variant` (#C4C6CF) at **15% opacity**. It should be barely visible—felt rather than seen.

---

## 5. Components: Precision Primitives

### Buttons & CTAs
- **Primary:** Gradient (`primary` to `secondary`), 8px radius, Weight 500 text.
- **Secondary:** `surface_container_high` background with `on_surface` text. No border.
- **Tertiary/Ghost:** No background. Underline only on hover to maintain "editorial" cleanliness.

### Input Fields
- **Radius:** 8px.
- **Background:** `surface_container_lowest` (#FFFFFF).
- **State:** On focus, transition the background to `surface_container_low` and apply a 1px `secondary` (#0B61A1) "Ghost Border" (20% opacity).

### Cards & Data Lists
- **Radius:** 12px (lg).
- **Separation:** Forbid dividers. Use `spacing-6` (1.5rem) of vertical white space to separate list items. If a list is very long, use alternating row colors (`surface` vs `surface_container_low`).

### Pills (Status Indicators)
- **Radius:** 20px (full).
- **Success:** `surface_container` with `on_tertiary_container` text. Keep colors desaturated to avoid a "stoplight" look. Premium design uses "muted" semantic colors.

### Additional Component: The "Intelligence Rail"
A 4px vertical accent bar using the `secondary` color placed to the left of "active" or "highlighted" data points. This provides a clear visual signal without cluttering the card with icons.

---

## 6. Do's and Don'ts

### Do
- **Do** use whitespace as a separator. If in doubt, add more `spacing-8`.
- **Do** use `on_surface_variant` for secondary text to create a soft, sophisticated hierarchy.
- **Do** align all data points to a strict baseline. Precision is the foundation of trust.

### Don't
- **Don't** use 100% opaque black (#000000) for anything. Use `on_background` (#191C1E).
- **Don't** use 1px borders between sidebar items. Use a 4px left-accent and a background shift for the "active" state.
- **Don't** use standard shadows. If it doesn't look like "ambient light," it’s too heavy.
- **Don't** use weights other than 400 and 500. Rely on size and color for distinction.