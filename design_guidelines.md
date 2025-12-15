# Design Guidelines: Internal Note Generator

## Design Approach

**Selected Approach:** Design System - Material Design

**Justification:** This is a utility-focused productivity tool requiring efficiency, consistency, and speed. Material Design provides excellent form components, clear visual hierarchy, and proven patterns for data-heavy applications.

**Key Principles:**
- Clarity over decoration
- Speed of task completion
- Consistent, predictable interactions
- Scannable information hierarchy

---

## Typography System

**Font Family:** Roboto (via Google Fonts CDN)

**Hierarchy:**
- Page Title: 2xl, font-medium (Tool title)
- Section Headers: lg, font-medium (Form sections)
- Labels: sm, font-medium, uppercase tracking-wide (Input labels)
- Body/Input Text: base, font-normal (Form inputs, generated notes)
- Helper Text: sm, font-normal (Instructions, validation messages)

---

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, and 8
- Micro spacing (between label and input): 2
- Component internal padding: 4
- Section spacing: 6
- Major section breaks: 8

**Container Structure:**
- Single-column centered layout
- Max-width: max-w-4xl mx-auto
- Page padding: px-4 py-8
- Two-column grid for preview: Form (left) + Generated Note (right) on desktop, stacked on mobile

---

## Component Library

### Core Layout
**Header:**
- Simple top bar with tool title
- Minimal padding (p-4)
- No navigation needed (single-purpose tool)

**Main Content Area:**
- Split layout: Input form (60% width) + Live preview (40% width) on lg screens
- Full-width stacked on mobile
- Gap between columns: gap-6

### Form Components

**Input Parsing Section:**
- Large text input for pasted contract/name
- Placeholder: "Paste: 122941JOSEPH DELANO WETTLESON"
- Auto-parse display below showing extracted Contract # and Name (read-only fields with subtle border)

**Date Picker:**
- Label: "Fecha de Viaje"
- Standard HTML5 date input with calendar icon
- Width: w-full md:w-64

**Document Status Selection:**
- Three grouped sections (Boarding Pass, Booking Confirmation, Payment Method)
- Each section contains:
  - Section label (font-medium)
  - Two checkboxes: "Missing" | "Wrong"
  - Grouped in rounded border containers with p-4
  - Space between groups: space-y-4

**Checkbox Design:**
- Material Design checkboxes
- Labels positioned to the right
- Adequate touch targets (min-h-11)
- Grouped horizontally: flex gap-6

### Preview Section

**Generated Note Display:**
- Sticky positioning on desktop (sticky top-8)
- Rounded border container
- White/neutral background with subtle border
- Padding: p-6
- Pre-formatted text display preserving line breaks
- Updates in real-time as user makes selections

**Action Button:**
- Primary "Copy to Clipboard" button
- Full width within preview container
- Icon: Clipboard icon from Heroicons
- Position: Below generated text with mt-6

---

## Visual Rhythm

**Form Flow:**
1. Input parsing (top priority)
2. Date selection
3. Document status checkboxes (grouped visually)
4. Generated preview (persistent, visible)

**Vertical Spacing:**
- Between form sections: space-y-6
- Within checkbox groups: space-y-2
- Between grouped sections: space-y-8

---

## Responsive Behavior

**Desktop (lg):**
- Side-by-side layout (form + preview)
- Preview is sticky for visibility during scrolling

**Tablet (md):**
- Maintain side-by-side but tighter spacing
- Preview scrolls naturally

**Mobile:**
- Single column stack
- Preview appears below all inputs
- Full-width buttons

---

## Interaction States

**Checkboxes:**
- Clear checked/unchecked states
- Hover effect on label for clickability
- Disabled state when parsing fails

**Copy Button:**
- Default state with icon + text
- Success state showing "Copied!" with checkmark icon (2-second transition)
- Return to default state

**Text Inputs:**
- Focus ring with subtle shadow
- Error state if parsing fails (red border + helper text below)

---

## Icons

**Library:** Heroicons (via CDN)
- Clipboard icon (copy button)
- Calendar icon (date input)
- Check icon (success state)

---

## Accessibility

- All form inputs have associated labels (visible, not placeholders only)
- Sufficient color contrast for text
- Keyboard navigation support
- Focus indicators on all interactive elements
- ARIA labels for icon-only elements
- Form validation messages clearly associated with inputs

---

## No Images Needed

This utility tool requires no imagery - pure functional interface focused on data entry and output generation.