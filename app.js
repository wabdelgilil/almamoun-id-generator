(() => {
  'use strict';

  // Exact ISO/IEC 7810 ID-1 (CR80) Portrait dimensions at 300 DPI
  // 53.98 mm / 25.4 * 300 = 637.56 -> 638 px
  // 85.60 mm / 25.4 * 300 = 1011.02 -> 1011 px
  const CARD_W = 638;
  const CARD_H = 1011;
  const CR80_W_MM = 53.98;
  const CR80_H_MM = 85.60;

  const COMPANY_FOOTER = 'المأمون العقارية  •  AL-MAMOUN REAL ESTATE';

  // Photo frame geometry (vertical Y is user-adjustable via slider)
  const PHOTO_CX = CARD_W / 2;
  const PHOTO_SIZE = 248;
  const PHOTO_R = PHOTO_SIZE / 2;

  const DEFAULTS = {
    bgOpacity: 65,
    photoY: 478,
    nameY: 668,
    titleY: 752,
    qrY: 872,
    qrX: Math.round(CARD_W / 2),
    nameSize: 36,
    titleSize: 25,
    qrSize: 128,
    companyLogoSize: 148,
    partnerLogoSize: 136,
    nameBgColor: '#1d4990',
    nameBorderColor: '#a3c111',
    titleBgColor: '#4c1e3c',
    titleBorderColor: '#c28b67'
  };
  const STORAGE_KEY = 'almamoun_id_layout_v5';

  const canvas = document.getElementById('idCardCanvas');
  const ctx = canvas.getContext('2d');

  const els = {
    photoDropzone: document.getElementById('photoDropzone'),
    photoInput: document.getElementById('photoInput'),
    dropzonePrompt: document.getElementById('dropzonePrompt'),
    dropzoneLoaded: document.getElementById('dropzoneLoaded'),
    photoThumb: document.getElementById('photoThumb'),
    photoFileName: document.getElementById('photoFileName'),
    resetPhotoBtn: document.getElementById('resetPhotoBtn'),
    cropControls: document.getElementById('cropControls'),
    photoZoom: document.getElementById('photoZoom'),
    photoZoomVal: document.getElementById('photoZoomVal'),
    centerPhotoBtn: document.getElementById('centerPhotoBtn'),
    bgOpacity: document.getElementById('bgOpacity'),
    bgOpacityVal: document.getElementById('bgOpacityVal'),
    photoPosY: document.getElementById('photoPosY'),
    photoPosYVal: document.getElementById('photoPosYVal'),
    namePosY: document.getElementById('namePosY'),
    namePosYVal: document.getElementById('namePosYVal'),
    titlePosY: document.getElementById('titlePosY'),
    titlePosYVal: document.getElementById('titlePosYVal'),
    qrPosY: document.getElementById('qrPosY'),
    qrPosYVal: document.getElementById('qrPosYVal'),
    qrPosX: document.getElementById('qrPosX'),
    qrPosXVal: document.getElementById('qrPosXVal'),
    nameSize: document.getElementById('nameSize'),
    nameSizeVal: document.getElementById('nameSizeVal'),
    titleSize: document.getElementById('titleSize'),
    titleSizeVal: document.getElementById('titleSizeVal'),
    qrSize: document.getElementById('qrSize'),
    qrSizeVal: document.getElementById('qrSizeVal'),
    companyLogoSize: document.getElementById('companyLogoSize'),
    companyLogoSizeVal: document.getElementById('companyLogoSizeVal'),
    partnerLogoSize: document.getElementById('partnerLogoSize'),
    partnerLogoSizeVal: document.getElementById('partnerLogoSizeVal'),
    nameBgColor: document.getElementById('nameBgColor'),
    nameBorderColor: document.getElementById('nameBorderColor'),
    titleBgColor: document.getElementById('titleBgColor'),
    titleBorderColor: document.getElementById('titleBorderColor'),
    resetPositionsBtn: document.getElementById('resetPositionsBtn'),
    empNameAr: document.getElementById('empNameAr'),
    empNameEn: document.getElementById('empNameEn'),
    empTitle: document.getElementById('empTitle'),
    empDept: document.getElementById('empDept'),
    empPhone: document.getElementById('empPhone'),
    newEmployeeBtn: document.getElementById('newEmployeeBtn'),
    cardFrame: document.getElementById('cardFrame'),
    downloadPngBtn: document.getElementById('downloadPngBtn'),
    downloadJpgBtn: document.getElementById('downloadJpgBtn'),
    downloadPdfBtn: document.getElementById('downloadPdfBtn'),
    printCardBtn: document.getElementById('printCardBtn'),
    printCardImage: document.getElementById('printCardImage'),
    statusToast: document.getElementById('statusToast'),
    headerCompanyLogo: document.getElementById('headerCompanyLogo')
  };

  const state = {
    buildingLogo: null,
    companyLogo: null,
    partnerLogo: null,
    employeePhoto: null,
    photoShape: 'square',
    bgOpacity: DEFAULTS.bgOpacity / 100,
    photoY: DEFAULTS.photoY,
    nameY: DEFAULTS.nameY,
    titleY: DEFAULTS.titleY,
    qrY: DEFAULTS.qrY,
    qrX: DEFAULTS.qrX,
    nameSize: DEFAULTS.nameSize,
    titleSize: DEFAULTS.titleSize,
    qrSize: DEFAULTS.qrSize,
    companyLogoSize: DEFAULTS.companyLogoSize,
    partnerLogoSize: DEFAULTS.partnerLogoSize,
    nameBgColor: DEFAULTS.nameBgColor,
    nameBorderColor: DEFAULTS.nameBorderColor,
    titleBgColor: DEFAULTS.titleBgColor,
    titleBorderColor: DEFAULTS.titleBorderColor,
    zoom: 100,
    offsetX: 0,
    offsetY: 0
  };

  // Locked Al-Ma'moun Real Estate palette
  const THEME = {
    sandBase: '#efe7dc',
    ivoryTint: '#faf6f0',
    plumDark: '#3c162f',
    plumMain: '#5b2548',
    plumLight: '#76345f',
    bronze: '#8c5238',
    bronzeGold: '#c28b67',
    textDark: '#23121d',
    textMuted: '#5b4551',
    photoBg: '#ebe1d4',
    footerText: '#f6ebe0'
  };

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  // Adjust hex brightness slightly so user-picked colors still get a subtle executive gradient
  function shadeHex(hex, percent) {
    const clean = (hex || '#000000').replace('#', '');
    if (clean.length !== 6) return hex;
    const num = parseInt(clean, 16);
    const clamp = (v) => Math.max(0, Math.min(255, v));
    const r = clamp(((num >> 16) & 0xff) + Math.round(2.55 * percent));
    const g = clamp(((num >> 8) & 0xff) + Math.round(2.55 * percent));
    const b = clamp((num & 0xff) + Math.round(2.55 * percent));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  function roundedRectPath(c, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + radius, y);
    c.arcTo(x + w, y, x + w, y + h, radius);
    c.arcTo(x + w, y + h, x, y + h, radius);
    c.arcTo(x, y + h, x, y, radius);
    c.arcTo(x, y, x + w, y, radius);
    c.closePath();
  }

  function fitFontSize(c, text, baseSize, minSize, maxWidth, weight = '800', family = 'Cairo') {
    let size = baseSize;
    while (size > minSize) {
      c.font = `${weight} ${size}px "${family}", "Segoe UI", Tahoma, sans-serif`;
      if (c.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  function drawPlaceholderAvatar(c, cx, cy, size) {
    c.save();
    c.fillStyle = THEME.photoBg;
    c.fillRect(cx - size / 2, cy - size / 2, size, size);

    c.fillStyle = 'rgba(91, 37, 72, 0.24)';
    c.beginPath();
    c.arc(cx, cy - size * 0.12, size * 0.19, 0, Math.PI * 2);
    c.fill();

    c.beginPath();
    c.arc(cx, cy + size * 0.42, size * 0.36, Math.PI, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function renderCard(c) {
    c.save();
    c.clearRect(0, 0, CARD_W, CARD_H);

    // 1. Clean White Base so background opacity slider (0% -> 100%) has full, smooth range
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, CARD_W, CARD_H);

    // 2. Building Logo as Full, Seamless Architectural Background
    // Fill top & bottom margins with exact building-logo cream rgb(233, 224, 213) at the SAME opacity so there is zero white band!
    const footerH = 50;
    if (state.buildingLogo && state.bgOpacity > 0) {
      const bImg = state.buildingLogo;
      const availH = CARD_H - footerH - 8;
      const scale = Math.min(CARD_W / bImg.width, availH / bImg.height);
      const drawW = bImg.width * scale;
      const drawH = bImg.height * scale;
      const dx = (CARD_W - drawW) / 2;
      const dy = 8 + (availH - drawH) / 2;

      c.save();
      c.globalAlpha = state.bgOpacity;
      c.fillStyle = 'rgb(233, 224, 213)';
      // Seamless top strip above building logo
      if (dy > 0) {
        c.fillRect(0, 0, CARD_W, Math.ceil(dy) + 1);
      }
      // Seamless bottom strip below building logo
      const bottomStart = Math.floor(dy + drawH) - 1;
      if (bottomStart < CARD_H) {
        c.fillRect(0, bottomStart, CARD_W, CARD_H - bottomStart);
      }
      c.drawImage(bImg, dx, dy, drawW, drawH);
      c.restore();

      // Very gentle radial softening ONLY behind the lower text area (scales with bgOpacity)
      c.save();
      const glowStrength = 0.42 * state.bgOpacity;
      const softGlow = c.createRadialGradient(CARD_W / 2, 725, 20, CARD_W / 2, 725, 270);
      softGlow.addColorStop(0, `rgba(255, 252, 248, ${glowStrength.toFixed(3)})`);
      softGlow.addColorStop(0.65, `rgba(255, 252, 248, ${(glowStrength * 0.4).toFixed(3)})`);
      softGlow.addColorStop(1, 'rgba(255, 252, 248, 0)');
      c.fillStyle = softGlow;
      c.fillRect(0, 520, CARD_W, 430);
      c.restore();
    }

    // 3. Slim Royal Plum Top Trim Line (doesn't cover the top Islamic frieze!)
    c.save();
    c.fillStyle = THEME.plumDark;
    c.fillRect(0, 0, CARD_W, 8);
    c.fillStyle = THEME.bronzeGold;
    c.fillRect(0, 8, CARD_W, 3);
    c.restore();

    // 4. Dual Top Logos: Centered exactly over the two 8-pointed Islamic stars (user-resizable!)
    // Right Star center: (529, 280) | Left Star center: (112, 280)
    if (state.companyLogo) {
      const logoSize = state.companyLogoSize;
      const logoX = 529 - logoSize / 2;
      const logoY = 280 - logoSize / 2;

      c.save();
      c.shadowColor = 'rgba(42, 16, 33, 0.26)';
      c.shadowBlur = 16;
      c.shadowOffsetY = 5;
      c.drawImage(state.companyLogo, logoX, logoY, logoSize, logoSize);
      c.restore();
    }

    if (state.partnerLogo) {
      const pSize = state.partnerLogoSize;
      const pX = 112 - pSize / 2;
      const pY = 280 - pSize / 2;
      const pRadius = Math.round(pSize * 0.15);

      c.save();
      c.shadowColor = 'rgba(30, 35, 50, 0.24)';
      c.shadowBlur = 14;
      c.shadowOffsetY = 5;
      roundedRectPath(c, pX - 5, pY - 5, pSize + 10, pSize + 10, pRadius + 4);
      c.fillStyle = '#ffffff';
      c.fill();
      c.restore();

      c.save();
      roundedRectPath(c, pX, pY, pSize, pSize, pRadius);
      c.clip();
      c.drawImage(state.partnerLogo, pX, pY, pSize, pSize);
      c.restore();
    }

    // 5. Employee Portrait Frame (Square default or Circle optional, user-adjustable vertical position)
    const photoCY = state.photoY;
    const sqX = PHOTO_CX - PHOTO_R;
    const sqY = photoCY - PHOTO_R;
    const sqCorner = 24;

    c.save();
    c.shadowColor = 'rgba(37, 20, 31, 0.30)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 10;
    if (state.photoShape === 'circle') {
      c.beginPath();
      c.arc(PHOTO_CX, photoCY, PHOTO_R + 9, 0, Math.PI * 2);
    } else {
      roundedRectPath(c, sqX - 9, sqY - 9, PHOTO_SIZE + 18, PHOTO_SIZE + 18, sqCorner + 7);
    }
    c.fillStyle = '#faf6f0';
    c.fill();
    c.restore();

    // Refined Plum -> Bronze Gold ring
    c.save();
    const ringGrad = c.createLinearGradient(
      PHOTO_CX - PHOTO_R,
      photoCY - PHOTO_R,
      PHOTO_CX + PHOTO_R,
      photoCY + PHOTO_R
    );
    ringGrad.addColorStop(0, THEME.plumDark);
    ringGrad.addColorStop(0.5, THEME.bronzeGold);
    ringGrad.addColorStop(1, THEME.plumMain);
    c.strokeStyle = ringGrad;
    c.lineWidth = 6.5;
    if (state.photoShape === 'circle') {
      c.beginPath();
      c.arc(PHOTO_CX, photoCY, PHOTO_R + 7, 0, Math.PI * 2);
    } else {
      roundedRectPath(c, sqX - 7, sqY - 7, PHOTO_SIZE + 14, PHOTO_SIZE + 14, sqCorner + 5);
    }
    c.stroke();
    c.restore();

    // Clip & Draw Employee Photo
    c.save();
    if (state.photoShape === 'circle') {
      c.beginPath();
      c.arc(PHOTO_CX, photoCY, PHOTO_R, 0, Math.PI * 2);
      c.closePath();
    } else {
      roundedRectPath(c, sqX, sqY, PHOTO_SIZE, PHOTO_SIZE, sqCorner);
    }
    c.clip();

    if (state.employeePhoto) {
      const img = state.employeePhoto;
      const coverScale = Math.max(PHOTO_SIZE / img.width, PHOTO_SIZE / img.height);
      const scale = coverScale * (state.zoom / 100);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = PHOTO_CX - drawW / 2 + state.offsetX * 1.4;
      const dy = photoCY - drawH / 2 + state.offsetY * 1.4;
      c.drawImage(img, dx, dy, drawW, drawH);
    } else {
      drawPlaceholderAvatar(c, PHOTO_CX, photoCY, PHOTO_SIZE);
    }
    c.restore();

    // 6. Hero Employee Name Capsule (Sleek Royal Plum pill — matches Company Logo, larger & bolder than Job Title)
    const nameAr = (els.empNameAr.value || '').trim() || 'اسم الموظف';
    const nameEn = (els.empNameEn.value || '').trim();
    const titleText = (els.empTitle.value || '').trim();
    const deptText = (els.empDept.value || '').trim();

    c.save();
    c.direction = 'rtl';
    const arSize = fitFontSize(c, nameAr, state.nameSize, 18, CARD_W - 120, '900', 'Cairo');
    c.font = `900 ${arSize}px "Cairo", "Segoe UI", Tahoma, sans-serif`;
    const arWidth = c.measureText(nameAr).width;

    let enWidth = 0;
    let enSize = Math.max(12, Math.round(state.nameSize * 0.5));
    if (nameEn) {
      c.direction = 'ltr';
      enSize = fitFontSize(c, nameEn, enSize, 12, CARD_W - 120, '600', 'Plus Jakarta Sans');
      c.font = `600 ${enSize}px "Plus Jakarta Sans", "Cairo", sans-serif`;
      enWidth = c.measureText(nameEn).width;
    }

    const namePillW = Math.min(CARD_W - 60, Math.max(240, Math.max(arWidth, enWidth) + 80));
    const namePillH = nameEn ? Math.round(arSize * 1.45 + enSize + 24) : Math.round(arSize * 1.35 + 20);
    const namePillX = (CARD_W - namePillW) / 2;
    const namePillY = state.nameY - namePillH / 2;
    const nameRadius = namePillH / 2;

    c.shadowColor = 'rgba(20, 48, 96, 0.30)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 6;

    const nameGrad = c.createLinearGradient(namePillX, namePillY, namePillX + namePillW, namePillY + namePillH);
    nameGrad.addColorStop(0, shadeHex(state.nameBgColor, -8));
    nameGrad.addColorStop(1, shadeHex(state.nameBgColor, 10));

    roundedRectPath(c, namePillX, namePillY, namePillW, namePillH, nameRadius);
    c.fillStyle = nameGrad;
    c.fill();

    // User-customizable border color (defaults to exact lime-green #a3c111 from the left logo)
    c.shadowColor = 'transparent';
    c.strokeStyle = state.nameBorderColor;
    c.lineWidth = 3.5;
    c.stroke();

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.direction = 'rtl';
    c.font = `900 ${arSize}px "Cairo", "Segoe UI", Tahoma, sans-serif`;
    c.fillStyle = '#ffffff';
    const arY = nameEn ? state.nameY - Math.round(enSize * 0.72) : state.nameY + 2;
    c.fillText(nameAr, CARD_W / 2, arY);

    if (nameEn) {
      c.direction = 'ltr';
      c.font = `600 ${enSize}px "Plus Jakarta Sans", "Cairo", sans-serif`;
      c.fillStyle = '#dce8fb';
      c.fillText(nameEn, CARD_W / 2, state.nameY + Math.round(arSize * 0.62));
    }
    c.restore();

    // Job Title — Sleek compact user-customizable capsule
    if (titleText) {
      const titleY = state.titleY;
      c.save();
      c.direction = 'rtl';
      const titleFontSize = fitFontSize(c, titleText, state.titleSize, 13, CARD_W - 120, '800', 'Cairo');
      c.font = `800 ${titleFontSize}px "Cairo", "Segoe UI", Tahoma, sans-serif`;
      const textW = c.measureText(titleText).width;
      const pillW = Math.min(CARD_W - 76, Math.max(190, textW + 64));
      const pillH = Math.round(titleFontSize * 1.35 + 18);
      const pillX = (CARD_W - pillW) / 2;
      const pillY = titleY - pillH / 2;

      c.shadowColor = 'rgba(37, 14, 29, 0.28)';
      c.shadowBlur = 14;
      c.shadowOffsetY = 5;

      const pillGrad = c.createLinearGradient(pillX, pillY, pillX + pillW, pillY + pillH);
      pillGrad.addColorStop(0, shadeHex(state.titleBgColor, -10));
      pillGrad.addColorStop(1, shadeHex(state.titleBgColor, 10));

      roundedRectPath(c, pillX, pillY, pillW, pillH, pillH / 2);
      c.fillStyle = pillGrad;
      c.fill();

      c.shadowColor = 'transparent';
      c.strokeStyle = state.titleBorderColor;
      c.lineWidth = 2.5;
      c.stroke();

      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.fillText(titleText, CARD_W / 2, titleY + 1);
      c.restore();
    }

    // Optional Department directly beneath Job Title
    if (deptText) {
      const deptY = state.titleY + 52;
      c.save();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.direction = 'rtl';
      c.lineJoin = 'round';
      const deptSize = fitFontSize(c, deptText, 23, 15, CARD_W - 88, '700', 'Cairo');
      c.font = `700 ${deptSize}px "Cairo", "Segoe UI", Tahoma, sans-serif`;
      c.strokeStyle = 'rgba(246, 239, 230, 0.94)';
      c.lineWidth = 7;
      c.strokeText(deptText, CARD_W / 2, deptY);
      c.fillStyle = '#3c162f';
      c.fillText(deptText, CARD_W / 2, deptY);
      c.restore();
    }

    // 7. vCard QR Code (appears automatically when phone number is entered)
    const phoneText = (els.empPhone.value || '').trim();
    if (phoneText && typeof window.qrcode === 'function') {
      drawVCardQr(c, state.qrX, state.qrY, state.qrSize, {
        name: nameAr || nameEn,
        title: titleText,
        phone: phoneText
      });
    }

    // 8. Slim Bottom Brand Footer Bar
    const footerY = CARD_H - footerH;
    c.save();
    c.fillStyle = THEME.plumDark;
    c.fillRect(0, footerY, CARD_W, footerH);

    c.fillStyle = THEME.bronzeGold;
    c.fillRect(0, footerY, CARD_W, 4);

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.direction = 'rtl';
    c.font = '700 16px "Cairo", "Plus Jakarta Sans", sans-serif';
    c.fillStyle = THEME.footerText;
    c.fillText(COMPANY_FOOTER, CARD_W / 2, footerY + footerH / 2 + 2);
    c.restore();

    c.restore();
  }

  function buildVCardString({ name, title, phone }) {
    const cleanPhone = phone.replace(/[^\d+]/g, '');
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${name}`,
      `N:;${name};;;`,
      'ORG:المأمون العقارية'
    ];
    if (title) lines.push(`TITLE:${title}`);
    lines.push(`TEL;TYPE=CELL:${cleanPhone || phone}`);
    lines.push('END:VCARD');
    return lines.join('\r\n');
  }

  function drawVCardQr(c, cx, cy, boxSize, info) {
    try {
      const qrFactory = window.qrcode;
      if (qrFactory.stringToBytesFuncs && qrFactory.stringToBytesFuncs['UTF-8']) {
        qrFactory.stringToBytes = qrFactory.stringToBytesFuncs['UTF-8'];
      }
      const qr = qrFactory(0, 'L');
      qr.addData(buildVCardString(info), 'Byte');
      qr.make();

      const count = qr.getModuleCount();
      const quietPad = 10;
      const innerSize = boxSize - quietPad * 2;
      const cell = innerSize / count;
      const x0 = cx - boxSize / 2;
      const y0 = cy - boxSize / 2;

      // Crisp white rounded tile with quiet zone so phone cameras scan instantly
      c.save();
      c.shadowColor = 'rgba(37, 14, 29, 0.22)';
      c.shadowBlur = 14;
      c.shadowOffsetY = 4;
      roundedRectPath(c, x0, y0, boxSize, boxSize, 14);
      c.fillStyle = '#ffffff';
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = THEME.bronzeGold;
      c.lineWidth = 2;
      c.stroke();

      c.fillStyle = '#1d0a16';
      for (let r = 0; r < count; r++) {
        for (let col = 0; col < count; col++) {
          if (qr.isDark(r, col)) {
            c.fillRect(
              x0 + quietPad + col * cell,
              y0 + quietPad + r * cell,
              Math.ceil(cell),
              Math.ceil(cell)
            );
          }
        }
      }
      c.restore();
    } catch (err) {
      console.error('QR render error:', err);
    }
  }

  function redraw() {
    renderCard(ctx);
  }

  let toastTimer = null;
  function showToast(msg) {
    els.statusToast.textContent = msg;
    els.statusToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.statusToast.hidden = true;
    }, 3200);
  }

  function getSafeFileBase() {
    // Strictly ASCII filename (no Arabic/Unicode) so Windows PVC card-printer software always accepts the file
    const enRaw = (els.empNameEn.value || '').trim();
    const ascii = enRaw.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (ascii) return ascii;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `Card_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  }

  // Patch standard JFIF APP0 header to exact 300 DPI so PVC card printers recognize CR80 physical size
  function patchJpeg300Dpi(jpegBytes) {
    // Standard JPEG starts with FF D8 FF E0 <lenHi> <lenLo> "JFIF\0" <verHi> <verLo> <units> <xHi> <xLo> <yHi> <yLo>
    if (
      jpegBytes.length > 20 &&
      jpegBytes[0] === 0xff &&
      jpegBytes[1] === 0xd8 &&
      jpegBytes[2] === 0xff &&
      jpegBytes[3] === 0xe0 &&
      jpegBytes[6] === 0x4a && // J
      jpegBytes[7] === 0x46 && // F
      jpegBytes[8] === 0x49 && // I
      jpegBytes[9] === 0x46 && // F
      jpegBytes[10] === 0x00
    ) {
      const out = new Uint8Array(jpegBytes);
      out[13] = 1;    // units = dots per inch
      out[14] = 0x01; // 300 >> 8
      out[15] = 0x2c; // 300 & 0xff
      out[16] = 0x01; // 300 >> 8
      out[17] = 0x2c; // 300 & 0xff
      return out;
    }
    return jpegBytes;
  }

  function dataUrlToUint8Array(dataUrl) {
    const base64 = dataUrl.split(',')[1];
    const binaryStr = atob(base64);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return bytes;
  }

  function exportImage(format) {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = CARD_W;
    outCanvas.height = CARD_H;
    renderCard(outCanvas.getContext('2d'));

    const isJpg = format === 'jpeg' || format === 'jpg';
    const mime = isJpg ? 'image/jpeg' : 'image/png';
    // Always use standard 3-letter .jpg extension for maximum compatibility with Windows card printers
    const ext = isJpg ? 'jpg' : 'png';

    const dataUrl = isJpg ? outCanvas.toDataURL(mime, 0.96) : outCanvas.toDataURL(mime);
    let bytes = dataUrlToUint8Array(dataUrl);
    if (isJpg) {
      bytes = patchJpeg300Dpi(bytes);
    }

    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.download = `AlMamoun_${getSafeFileBase()}.${ext}`;
    link.href = url;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(`تم تحميل البطاقة (${link.download}) بدقة 300 DPI متوافقة مع برامج الطباعة`);
  }

  function buildCr80PdfBlob(jpegDataUrl) {
    const base64 = jpegDataUrl.split(',')[1];
    const binaryStr = atob(base64);
    const jpegBytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      jpegBytes[i] = binaryStr.charCodeAt(i);
    }

    const wPt = (CR80_W_MM * 72 / 25.4).toFixed(3);
    const hPt = (CR80_H_MM * 72 / 25.4).toFixed(3);

    const enc = new TextEncoder();
    const parts = [];
    const offsets = [0];
    let byteLen = 0;

    function pushStr(str) {
      const bytes = enc.encode(str);
      parts.push(bytes);
      byteLen += bytes.length;
    }

    function pushBytes(bytes) {
      parts.push(bytes);
      byteLen += bytes.length;
    }

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

    offsets.push(byteLen);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets.push(byteLen);
    pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    offsets.push(byteLen);
    pushStr(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
    );

    offsets.push(byteLen);
    pushStr(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${CARD_W} /Height ${CARD_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    const streamContent = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`;
    offsets.push(byteLen);
    pushStr(`5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`);

    const xrefPos = byteLen;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr('0000000000 65535 f \n');
    for (let i = 1; i < offsets.length; i++) {
      pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    }

    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  function exportPdf() {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = CARD_W;
    outCanvas.height = CARD_H;
    renderCard(outCanvas.getContext('2d'));

    const jpegDataUrl = outCanvas.toDataURL('image/jpeg', 0.98);
    const pdfBlob = buildCr80PdfBlob(jpegDataUrl);
    const url = URL.createObjectURL(pdfBlob);

    const link = document.createElement('a');
    link.download = `ID_${getSafeFileBase()}_CR80.pdf`;
    link.href = url;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('تم تحميل ملف PDF بالمقاس المعتمد (53.98 × 85.60 مم)');
  }

  function printCard() {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = CARD_W;
    outCanvas.height = CARD_H;
    renderCard(outCanvas.getContext('2d'));

    els.printCardImage.src = outCanvas.toDataURL('image/png');
    els.printCardImage.onload = () => {
      window.print();
    };
  }

  function clearPhoto() {
    state.employeePhoto = null;
    state.zoom = 100;
    state.offsetX = 0;
    state.offsetY = 0;
    els.photoInput.value = '';
    els.dropzonePrompt.hidden = false;
    els.dropzoneLoaded.hidden = true;
    els.resetPhotoBtn.hidden = true;
    els.cropControls.hidden = true;
    els.photoZoom.value = 100;
    els.photoZoomVal.textContent = '100%';
  }

  function handlePhotoFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const img = await loadImage(ev.target.result);
        state.employeePhoto = img;
        state.zoom = 100;
        state.offsetX = 0;
        state.offsetY = 0;
        els.photoZoom.value = 100;
        els.photoZoomVal.textContent = '100%';

        els.photoThumb.src = ev.target.result;
        els.photoFileName.textContent = file.name;
        els.dropzonePrompt.hidden = true;
        els.dropzoneLoaded.hidden = false;
        els.resetPhotoBtn.hidden = false;
        els.cropControls.hidden = false;
        redraw();
      } catch {
        showToast('تعذر قراءة الصورة، يرجى اختيار ملف صورة صالح');
      }
    };
    reader.readAsDataURL(file);
  }

  function bindEvents() {
    els.photoDropzone.addEventListener('click', () => els.photoInput.click());
    els.photoDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        els.photoInput.click();
      }
    });

    els.photoInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handlePhotoFile(e.target.files[0]);
      }
    });

    els.photoDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      els.photoDropzone.classList.add('is-dragover');
    });
    els.photoDropzone.addEventListener('dragleave', () => {
      els.photoDropzone.classList.remove('is-dragover');
    });
    els.photoDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      els.photoDropzone.classList.remove('is-dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handlePhotoFile(e.dataTransfer.files[0]);
      }
    });

    els.resetPhotoBtn.addEventListener('click', () => {
      clearPhoto();
      redraw();
    });

    els.photoZoom.addEventListener('input', (e) => {
      state.zoom = Number(e.target.value);
      els.photoZoomVal.textContent = `${state.zoom}%`;
      redraw();
    });

    els.centerPhotoBtn.addEventListener('click', () => {
      state.zoom = 100;
      state.offsetX = 0;
      state.offsetY = 0;
      els.photoZoom.value = 100;
      els.photoZoomVal.textContent = '100%';
      redraw();
    });

    // Direct drag on card preview to position photo
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origOffX = 0;
    let origOffY = 0;

    els.cardFrame.addEventListener('pointerdown', (e) => {
      if (!state.employeePhoto) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      origOffX = state.offsetX;
      origOffY = state.offsetY;
      els.cardFrame.classList.add('is-dragging');
      els.cardFrame.setPointerCapture(e.pointerId);
    });

    els.cardFrame.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = (e.clientX - startX) * 0.9;
      const dy = (e.clientY - startY) * 0.9;
      state.offsetX = Math.max(-150, Math.min(150, Math.round(origOffX + dx)));
      state.offsetY = Math.max(-150, Math.min(150, Math.round(origOffY + dy)));
      redraw();
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      els.cardFrame.classList.remove('is-dragging');
    };
    els.cardFrame.addEventListener('pointerup', endDrag);
    els.cardFrame.addEventListener('pointercancel', endDrag);

    els.cardFrame.addEventListener('wheel', (e) => {
      if (!state.employeePhoto) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 6 : -6;
      state.zoom = Math.max(100, Math.min(260, state.zoom + delta));
      els.photoZoom.value = state.zoom;
      els.photoZoomVal.textContent = `${state.zoom}%`;
      redraw();
    }, { passive: false });

    // Live form updates
    [els.empNameAr, els.empNameEn, els.empTitle, els.empDept, els.empPhone].forEach((input) => {
      input.addEventListener('input', redraw);
    });

    // One-click reset for next employee
    els.newEmployeeBtn.addEventListener('click', () => {
      clearPhoto();
      els.empNameAr.value = '';
      els.empNameEn.value = '';
      els.empTitle.value = '';
      els.empDept.value = '';
      els.empPhone.value = '';
      redraw();
      els.empNameAr.focus();
      showToast('تم مسح البيانات — جاهز لإدخال موظف جديد');
    });

    // Photo shape toggle (Square default / Circle optional)
    document.querySelectorAll('input[name="photoShape"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        state.photoShape = e.target.value;
        redraw();
      });
    });
  }

  function saveLayoutPrefs() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bgOpacity: Math.round(state.bgOpacity * 100),
          photoY: state.photoY,
          nameY: state.nameY,
          titleY: state.titleY,
          qrY: state.qrY,
          qrX: state.qrX,
          nameSize: state.nameSize,
          titleSize: state.titleSize,
          qrSize: state.qrSize,
          companyLogoSize: state.companyLogoSize,
          partnerLogoSize: state.partnerLogoSize,
          nameBgColor: state.nameBgColor,
          nameBorderColor: state.nameBorderColor,
          titleBgColor: state.titleBgColor,
          titleBorderColor: state.titleBorderColor
        })
      );
    } catch {
      // ignore storage errors
    }
  }

  function applyLayoutToControls() {
    const bgPct = Math.round(state.bgOpacity * 100);
    els.bgOpacity.value = bgPct;
    els.bgOpacityVal.textContent = `${bgPct}%`;
    els.photoPosY.value = state.photoY;
    els.photoPosYVal.textContent = String(state.photoY);
    els.namePosY.value = state.nameY;
    els.namePosYVal.textContent = String(state.nameY);
    els.titlePosY.value = state.titleY;
    els.titlePosYVal.textContent = String(state.titleY);
    els.qrPosY.value = state.qrY;
    els.qrPosYVal.textContent = String(state.qrY);
    els.qrPosX.value = state.qrX;
    els.qrPosXVal.textContent = String(state.qrX);
    els.nameSize.value = state.nameSize;
    els.nameSizeVal.textContent = String(state.nameSize);
    els.titleSize.value = state.titleSize;
    els.titleSizeVal.textContent = String(state.titleSize);
    els.qrSize.value = state.qrSize;
    els.qrSizeVal.textContent = String(state.qrSize);
    els.companyLogoSize.value = state.companyLogoSize;
    els.companyLogoSizeVal.textContent = String(state.companyLogoSize);
    els.partnerLogoSize.value = state.partnerLogoSize;
    els.partnerLogoSizeVal.textContent = String(state.partnerLogoSize);
    els.nameBgColor.value = state.nameBgColor;
    els.nameBorderColor.value = state.nameBorderColor;
    els.titleBgColor.value = state.titleBgColor;
    els.titleBorderColor.value = state.titleBorderColor;
  }

  function loadLayoutPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved) {
        if (typeof saved.bgOpacity === 'number') state.bgOpacity = saved.bgOpacity / 100;
        if (typeof saved.photoY === 'number') state.photoY = saved.photoY;
        if (typeof saved.nameY === 'number') state.nameY = saved.nameY;
        if (typeof saved.titleY === 'number') state.titleY = saved.titleY;
        if (typeof saved.qrY === 'number') state.qrY = saved.qrY;
        if (typeof saved.qrX === 'number') state.qrX = saved.qrX;
        if (typeof saved.nameSize === 'number') state.nameSize = saved.nameSize;
        if (typeof saved.titleSize === 'number') state.titleSize = saved.titleSize;
        if (typeof saved.qrSize === 'number') state.qrSize = saved.qrSize;
        if (typeof saved.companyLogoSize === 'number') state.companyLogoSize = saved.companyLogoSize;
        if (typeof saved.partnerLogoSize === 'number') state.partnerLogoSize = saved.partnerLogoSize;
        if (typeof saved.nameBgColor === 'string') state.nameBgColor = saved.nameBgColor;
        if (typeof saved.nameBorderColor === 'string') state.nameBorderColor = saved.nameBorderColor;
        if (typeof saved.titleBgColor === 'string') state.titleBgColor = saved.titleBgColor;
        if (typeof saved.titleBorderColor === 'string') state.titleBorderColor = saved.titleBorderColor;
      }
    } catch {
      // ignore storage errors
    }
    applyLayoutToControls();
  }

  // Bind layout & export listeners
  function bindLayoutAndExportEvents() {
    const onBgOpacityChange = (e) => {
      const pct = Number(e.target.value);
      state.bgOpacity = pct / 100;
      els.bgOpacityVal.textContent = `${pct}%`;
      saveLayoutPrefs();
      redraw();
    };
    els.bgOpacity.addEventListener('input', onBgOpacityChange);
    els.bgOpacity.addEventListener('change', onBgOpacityChange);

    const onPhotoYChange = (e) => {
      state.photoY = Number(e.target.value);
      els.photoPosYVal.textContent = String(state.photoY);
      saveLayoutPrefs();
      redraw();
    };
    els.photoPosY.addEventListener('input', onPhotoYChange);
    els.photoPosY.addEventListener('change', onPhotoYChange);

    const onNameYChange = (e) => {
      state.nameY = Number(e.target.value);
      els.namePosYVal.textContent = String(state.nameY);
      saveLayoutPrefs();
      redraw();
    };
    els.namePosY.addEventListener('input', onNameYChange);
    els.namePosY.addEventListener('change', onNameYChange);

    const onTitleYChange = (e) => {
      state.titleY = Number(e.target.value);
      els.titlePosYVal.textContent = String(state.titleY);
      saveLayoutPrefs();
      redraw();
    };
    els.titlePosY.addEventListener('input', onTitleYChange);
    els.titlePosY.addEventListener('change', onTitleYChange);

    const onQrYChange = (e) => {
      state.qrY = Number(e.target.value);
      els.qrPosYVal.textContent = String(state.qrY);
      saveLayoutPrefs();
      redraw();
    };
    els.qrPosY.addEventListener('input', onQrYChange);
    els.qrPosY.addEventListener('change', onQrYChange);

    const onQrXChange = (e) => {
      state.qrX = Number(e.target.value);
      els.qrPosXVal.textContent = String(state.qrX);
      saveLayoutPrefs();
      redraw();
    };
    els.qrPosX.addEventListener('input', onQrXChange);
    els.qrPosX.addEventListener('change', onQrXChange);

    const onNameSizeChange = (e) => {
      state.nameSize = Number(e.target.value);
      els.nameSizeVal.textContent = String(state.nameSize);
      saveLayoutPrefs();
      redraw();
    };
    els.nameSize.addEventListener('input', onNameSizeChange);
    els.nameSize.addEventListener('change', onNameSizeChange);

    const onTitleSizeChange = (e) => {
      state.titleSize = Number(e.target.value);
      els.titleSizeVal.textContent = String(state.titleSize);
      saveLayoutPrefs();
      redraw();
    };
    els.titleSize.addEventListener('input', onTitleSizeChange);
    els.titleSize.addEventListener('change', onTitleSizeChange);

    const onQrSizeChange = (e) => {
      state.qrSize = Number(e.target.value);
      els.qrSizeVal.textContent = String(state.qrSize);
      saveLayoutPrefs();
      redraw();
    };
    els.qrSize.addEventListener('input', onQrSizeChange);
    els.qrSize.addEventListener('change', onQrSizeChange);

    const onCompanyLogoSizeChange = (e) => {
      state.companyLogoSize = Number(e.target.value);
      els.companyLogoSizeVal.textContent = String(state.companyLogoSize);
      saveLayoutPrefs();
      redraw();
    };
    els.companyLogoSize.addEventListener('input', onCompanyLogoSizeChange);
    els.companyLogoSize.addEventListener('change', onCompanyLogoSizeChange);

    const onPartnerLogoSizeChange = (e) => {
      state.partnerLogoSize = Number(e.target.value);
      els.partnerLogoSizeVal.textContent = String(state.partnerLogoSize);
      saveLayoutPrefs();
      redraw();
    };
    els.partnerLogoSize.addEventListener('input', onPartnerLogoSizeChange);
    els.partnerLogoSize.addEventListener('change', onPartnerLogoSizeChange);

    // Color pickers
    const colorBindings = [
      ['nameBgColor', els.nameBgColor],
      ['nameBorderColor', els.nameBorderColor],
      ['titleBgColor', els.titleBgColor],
      ['titleBorderColor', els.titleBorderColor]
    ];
    colorBindings.forEach(([key, input]) => {
      const onColor = (e) => {
        state[key] = e.target.value;
        saveLayoutPrefs();
        redraw();
      };
      input.addEventListener('input', onColor);
      input.addEventListener('change', onColor);
    });

    // Screen Eyedropper (Color Pickup) buttons
    document.querySelectorAll('.btn-eyedropper').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetKey = btn.dataset.target;
        const inputEl = els[targetKey];
        if (!inputEl) return;

        if ('EyeDropper' in window) {
          try {
            const eyeDropper = new window.EyeDropper();
            const result = await eyeDropper.open();
            if (result && result.sRGBHex) {
              state[targetKey] = result.sRGBHex;
              inputEl.value = result.sRGBHex;
              saveLayoutPrefs();
              redraw();
            }
          } catch {
            // User cancelled eyedropper
          }
        } else {
          inputEl.click();
        }
      });
    });

    els.resetPositionsBtn.addEventListener('click', () => {
      state.bgOpacity = DEFAULTS.bgOpacity / 100;
      state.photoY = DEFAULTS.photoY;
      state.nameY = DEFAULTS.nameY;
      state.titleY = DEFAULTS.titleY;
      state.qrY = DEFAULTS.qrY;
      state.qrX = DEFAULTS.qrX;
      state.nameSize = DEFAULTS.nameSize;
      state.titleSize = DEFAULTS.titleSize;
      state.qrSize = DEFAULTS.qrSize;
      state.companyLogoSize = DEFAULTS.companyLogoSize;
      state.partnerLogoSize = DEFAULTS.partnerLogoSize;
      state.nameBgColor = DEFAULTS.nameBgColor;
      state.nameBorderColor = DEFAULTS.nameBorderColor;
      state.titleBgColor = DEFAULTS.titleBgColor;
      state.titleBorderColor = DEFAULTS.titleBorderColor;
      applyLayoutToControls();
      saveLayoutPrefs();
      redraw();
    });

    els.downloadPngBtn.addEventListener('click', () => exportImage('png'));
    els.downloadJpgBtn.addEventListener('click', () => exportImage('jpeg'));
    els.downloadPdfBtn.addEventListener('click', exportPdf);
    els.printCardBtn.addEventListener('click', printCard);
  }

  async function init() {
    loadLayoutPrefs();
    bindEvents();
    bindLayoutAndExportEvents();

    const buildingSrc = (window.ID_CARD_ASSETS && window.ID_CARD_ASSETS.buildingLogo) || 'assets/building-logo.png';
    const companySrc = (window.ID_CARD_ASSETS && window.ID_CARD_ASSETS.companyLogo) || 'assets/company-logo.png';
    const partnerSrc = (window.ID_CARD_ASSETS && window.ID_CARD_ASSETS.partnerLogo) || 'assets/partner-logo.png';

    if (els.headerCompanyLogo && window.ID_CARD_ASSETS && window.ID_CARD_ASSETS.companyLogo) {
      els.headerCompanyLogo.src = window.ID_CARD_ASSETS.companyLogo;
    }

    try {
      const [bLogo, cLogo, pLogo] = await Promise.all([
        loadImage(buildingSrc),
        loadImage(companySrc),
        loadImage(partnerSrc)
      ]);
      state.buildingLogo = bLogo;
      state.companyLogo = cLogo;
      state.partnerLogo = pLogo;
    } catch (err) {
      console.error('Error loading logos:', err);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(redraw);
    }
    redraw();
  }

  init();
})();
