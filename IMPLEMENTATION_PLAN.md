# Al-Ma'moun Real Estate — Employee ID Card Generator (CR80)

## Overview
A standalone, pure HTML/CSS/Vanilla JavaScript Employee ID Card Generator built specifically for **المأمون العقارية (Al-Ma'moun Real Estate)**. Works offline directly from `index.html` or over any local HTTP server.

## Specifications
- **Card Standard**: ISO/IEC 7810 ID-1 (**CR80**) — Portrait (`53.98 × 85.60 mm`)
- **Print Resolution**: **300 DPI** (`638 × 1011 px`)
- **Export Formats**:
  - **JPG (300 DPI)** with ASCII-safe filename, standard `.jpg` extension, and JFIF 300 DPI metadata header for full PVC card printer software compatibility
  - **PNG (300 DPI)** lossless export
  - **PDF (CR80)** exact physical-size (`53.98 × 85.60 mm`) zero-dependency client-side PDF
  - **Direct Print** (`@page { size: 53.98mm 85.6mm; margin: 0; }`)

## Implemented Features
- [x] Full seamless architectural building-logo background (`assets/building-logo.png`) with 0%–100% opacity control and exact `rgb(233, 224, 213)` margin matching
- [x] Dual top logos centered over the two 8-pointed Islamic stars (`assets/company-logo.png` with cleaned transparent circular mask + `assets/partner-logo.png`), independently resizable
- [x] Interactive employee photo upload (click or drag-and-drop), square/circle frame toggle, mouse drag-to-pan, wheel/slider zoom, and 1-click center
- [x] Focused employee form: Arabic Name, optional English Name, Job Title, optional Department, and Phone Number
- [x] Automatic offline **vCard 3.0 QR Code** (`qrcode.min.js`) with full UTF-8 Arabic support — scanning opens native "Add to Contacts" on Android & iOS
- [x] Free vertical positioning (`0–1011`) for Photo, Name, Job Title, and QR Code + horizontal positioning (`0–638`) for QR Code
- [x] Adjustable sizes for Name, Job Title, QR Code, and both logos
- [x] Color pickers + native Screen **EyeDropper** (Color Pickup) for Name & Job Title background and border colors
- [x] Automatic `localStorage` persistence of all layout/size/color settings + 1-click reset & 1-click "New Employee" clear
- [x] Local Git repository initialized and committed (ready for manual GitHub push)
