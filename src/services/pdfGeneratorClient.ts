import { PDFDocument, rgb, StandardFonts, PDFPage, PDFFont, RGB } from "pdf-lib";

/**
 * Sanitizes string for standard PDF Helvetica font (WinAnsi / Latin-1 compatible)
 * Prevents character rendering bugs and crashes.
 */
function cleanPdfText(str: any): string {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/•/g, "*")
    .replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Wraps text into lines that do not exceed maxWidth according to font size
 */
function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const sanitized = cleanPdfText(text);
  if (!sanitized) return [];

  const words = sanitized.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if (!word) continue;
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const testWidth = font.widthOfTextAtSize(testLine, fontSize);

    if (testWidth <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) {
        lines.push(currentLine);
      }
      // If single word is longer than maxWidth, break by letters
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let partial = "";
        for (const char of word) {
          if (font.widthOfTextAtSize(partial + char, fontSize) <= maxWidth) {
            partial += char;
          } else {
            if (partial) lines.push(partial);
            partial = char;
          }
        }
        currentLine = partial;
      } else {
        currentLine = word;
      }
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

export async function generateClientResumePdf(data: any, uploadedPdfBuffer?: ArrayBuffer | Uint8Array) {
  const doc = await PDFDocument.create();

  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontOblique = await doc.embedFont(StandardFonts.HelveticaOblique);

  // Carutapera & Modern Brand Color Palette
  const primaryBlue = rgb(6 / 255, 71 / 255, 247 / 255);
  const darkNavy = rgb(0 / 255, 56 / 255, 168 / 255);
  const titleColor = rgb(15 / 255, 23 / 255, 42 / 255);
  const bodyColor = rgb(51 / 255, 65 / 255, 85 / 255);
  const mutedColor = rgb(100 / 255, 116 / 255, 139 / 255);
  const cardBg = rgb(248 / 255, 250 / 255, 252 / 255);
  const cardBorder = rgb(226 / 255, 232 / 255, 240 / 255);
  const chipBg = rgb(239 / 255, 246 / 255, 255 / 255);
  const chipBorder = rgb(191 / 255, 219 / 255, 254 / 255);

  const leftMargin = 38;
  const contentWidth = 595.28 - leftMargin * 2; // 519.28
  const bottomMargin = 48;

  let currentPage = doc.addPage([595.28, 841.89]); // A4 Size

  // Decorative Top Ribbon (Blue, Yellow, Coral Red, Green — Official Juvrrículo + Carutapera Palette)
  const drawTopRibbon = (p: PDFPage) => {
    const barW = contentWidth / 4;
    p.drawRectangle({ x: leftMargin, y: 818, width: barW, height: 4, color: rgb(6 / 255, 71 / 255, 247 / 255) });
    p.drawRectangle({ x: leftMargin + barW, y: 818, width: barW, height: 4, color: rgb(255 / 255, 210 / 255, 26 / 255) });
    p.drawRectangle({ x: leftMargin + barW * 2, y: 818, width: barW, height: 4, color: rgb(242 / 255, 56 / 255, 20 / 255) });
    p.drawRectangle({ x: leftMargin + barW * 3, y: 818, width: barW, height: 4, color: rgb(22 / 255, 163 / 255, 74 / 255) });

    p.drawText("PREFEITURA MUNICIPAL DE CARUTAPERA - MA  |  SECRETARIA DA JUVENTUDE (SEJUVIR)  |  QUEM AMA CUIDA", {
      x: leftMargin + 4,
      y: 805,
      size: 6.8,
      font: fontBold,
      color: darkNavy,
    });

    // Right-aligned JUVRRÍCULO Official Brand Badge
    const brandBadgeText = "JUVRRICULO OFICIAL";
    const badgeW = fontBold.widthOfTextAtSize(brandBadgeText, 6.8) + 12;
    const badgeX = leftMargin + contentWidth - badgeW;
    p.drawRectangle({
      x: badgeX,
      y: 802,
      width: badgeW,
      height: 11,
      color: primaryBlue,
    });
    p.drawText(brandBadgeText, {
      x: badgeX + 6,
      y: 805,
      size: 6.8,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
  };

  const drawFooter = (p: PDFPage, pageNum = 1) => {
    p.drawLine({
      start: { x: leftMargin, y: 36 },
      end: { x: 595.28 - leftMargin, y: 36 },
      thickness: 0.6,
      color: cardBorder,
    });

    const footerText = `SEJUVIR · Carutapera - MA · Banco Oficial de Talentos Juvenis · Emitido em ${new Date().toLocaleDateString("pt-BR")}`;
    p.drawText(cleanPdfText(footerText), {
      x: leftMargin + 6,
      y: 25,
      size: 7,
      font: fontRegular,
      color: mutedColor,
    });

    const pageStr = `Pág. ${pageNum}`;
    const pStrWidth = fontRegular.widthOfTextAtSize(pageStr, 7);
    p.drawText(pageStr, {
      x: 595.28 - leftMargin - pStrWidth - 6,
      y: 25,
      size: 7,
      font: fontRegular,
      color: mutedColor,
    });
  };

  drawTopRibbon(currentPage);
  drawFooter(currentPage, 1);

  // Load and embed candidate photo if provided
  let embeddedImg: any = null;
  if (data.photo_url && typeof data.photo_url === "string") {
    try {
      let imageBytes: Uint8Array | null = null;
      if (data.photo_url.startsWith("data:image/svg+xml")) {
        if (typeof document !== "undefined") {
          const rasterized = await new Promise<string | null>((resolve) => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement("canvas");
              canvas.width = 240;
              canvas.height = 300;
              const ctx = canvas.getContext("2d");
              if (!ctx) {
                resolve(null);
                return;
              }
              ctx.fillStyle = "#FFFFFF";
              ctx.fillRect(0, 0, 240, 300);
              ctx.drawImage(img, 0, 0, 240, 300);
              resolve(canvas.toDataURL("image/jpeg", 0.9));
            };
            img.onerror = () => resolve(null);
            img.src = data.photo_url;
          });
          if (rasterized && rasterized.includes(",")) {
            const base64Data = rasterized.split(",")[1];
            const binaryString = atob(base64Data);
            imageBytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              imageBytes[i] = binaryString.charCodeAt(i);
            }
          }
        }
      } else if (data.photo_url.startsWith("data:image")) {
        const base64Data = data.photo_url.split(",")[1];
        if (base64Data) {
          const binaryString = atob(base64Data);
          imageBytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            imageBytes[i] = binaryString.charCodeAt(i);
          }
        }
      } else if (data.photo_url.startsWith("http") || data.photo_url.startsWith("/uploads") || data.photo_url.startsWith("/assets")) {
        const res = await fetch(data.photo_url);
        if (res.ok) {
          const ab = await res.arrayBuffer();
          imageBytes = new Uint8Array(ab);
        }
      }

      if (imageBytes && imageBytes.length > 0) {
        try {
          embeddedImg = await doc.embedJpg(imageBytes);
        } catch {
          embeddedImg = await doc.embedPng(imageBytes);
        }
      }
    } catch (imgErr) {
      console.warn("Aviso ao carregar foto do candidato no PDF cliente:", imgErr);
    }
  }

  // Draw Candidate Header Box with generous, calculated padding
  const boxHeight = 98;
  const boxY = 696;
  currentPage.drawRectangle({
    x: leftMargin,
    y: boxY,
    width: contentWidth,
    height: boxHeight,
    color: cardBg,
    borderColor: cardBorder,
    borderWidth: 1,
  });

  const photoWidth = 64;
  const photoHeight = 80;
  const hasPhoto = Boolean(embeddedImg);
  const textLeft = leftMargin + 14;
  const textAvailableWidth = hasPhoto ? contentWidth - photoWidth - 36 : contentWidth - 28;

  if (hasPhoto && embeddedImg) {
    const photoX = leftMargin + contentWidth - photoWidth - 10;
    const photoY = boxY + 9;

    // Photo frame
    currentPage.drawRectangle({
      x: photoX - 1,
      y: photoY - 1,
      width: photoWidth + 2,
      height: photoHeight + 2,
      color: rgb(1, 1, 1),
      borderColor: rgb(203 / 255, 213 / 255, 225 / 255),
      borderWidth: 1,
    });

    currentPage.drawImage(embeddedImg, {
      x: photoX,
      y: photoY,
      width: photoWidth,
      height: photoHeight,
    });
  }

  // Row 1: Candidate Name (Clean, Bold, High Legibility)
  const candidateName = cleanPdfText(data.full_name || "Candidato").toUpperCase();
  const nameLines = wrapText(candidateName, fontBold, 14, textAvailableWidth);
  const displayName = nameLines[0] || "CANDIDATO";
  currentPage.drawText(displayName, {
    x: textLeft,
    y: boxY + 76,
    size: 14,
    font: fontBold,
    color: titleColor,
  });

  // Row 2: Desired Role / Title
  const candidateRole = cleanPdfText(data.title || "Jovem em busca de oportunidade").toUpperCase();
  const roleLines = wrapText(candidateRole, fontBold, 9.5, textAvailableWidth);
  currentPage.drawText(roleLines[0] || "", {
    x: textLeft,
    y: boxY + 61,
    size: 9.5,
    font: fontBold,
    color: primaryBlue,
  });

  // Row 3: Contacts Line
  const contactParts: string[] = [];
  if (data.phone) contactParts.push(`WhatsApp: ${cleanPdfText(data.phone)}`);
  if (data.email) contactParts.push(`E-mail: ${cleanPdfText(data.email)}`);
  if (data.birth_date) {
    const bparts = String(data.birth_date).split("-");
    if (bparts.length === 3) {
      const y = parseInt(bparts[0], 10);
      const m = parseInt(bparts[1], 10);
      const d = parseInt(bparts[2], 10);
      const today = new Date();
      let age = today.getFullYear() - y;
      if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age--;
      contactParts.push(`Nasc.: ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y} (${age} anos)`);
    } else {
      contactParts.push(`Nasc.: ${cleanPdfText(data.birth_date)}`);
    }
  }
  if (data.marital_status) contactParts.push(`Estado Civil: ${cleanPdfText(data.marital_status)}`);
  if (data.cnh && data.cnh !== "Nao possui") contactParts.push(`CNH: ${cleanPdfText(data.cnh)}`);

  const contactString = contactParts.join("   |   ");
  const contactLines = wrapText(contactString, fontRegular, 7.8, textAvailableWidth);
  currentPage.drawText(contactLines[0] || "", {
    x: textLeft,
    y: boxY + 46,
    size: 7.8,
    font: fontRegular,
    color: bodyColor,
  });

  // Row 4: Address
  const addrParts: string[] = [];
  if (data.street) {
    addrParts.push(cleanPdfText(data.street) + (data.address_number ? `, nº ${cleanPdfText(data.address_number)}` : ""));
  }
  if (data.neighborhood) addrParts.push(`Bairro: ${cleanPdfText(data.neighborhood)}`);
  addrParts.push(data.city ? `${cleanPdfText(data.city)} - ${cleanPdfText(data.state || "MA")}` : "Carutapera - MA");
  if (data.zip_code) addrParts.push(`CEP: ${cleanPdfText(data.zip_code)}`);

  const addrString = `Endereço: ${addrParts.join("   |   ")}`;
  const addrLines = wrapText(addrString, fontRegular, 7.5, textAvailableWidth);
  currentPage.drawText(addrLines[0] || "", {
    x: textLeft,
    y: boxY + 33,
    size: 7.5,
    font: fontRegular,
    color: mutedColor,
  });

  // Row 5: Institutional Status Badge Chip
  const badgeBarY = boxY + 10;
  const badgeText = cleanPdfText(
    `ÁREA: ${(data.area || "Geral").toUpperCase()}   •   TURNO: ${(data.shift_preference || "Comercial").toUpperCase()}   •   STATUS: ${(data.availability === "disponivel" ? "DISPONÍVEL IMEDIATO" : data.availability || "DISPONÍVEL").toUpperCase()}`
  );
  currentPage.drawRectangle({
    x: textLeft,
    y: badgeBarY,
    width: textAvailableWidth,
    height: 14,
    color: chipBg,
    borderColor: chipBorder,
    borderWidth: 0.6,
  });
  currentPage.drawText(badgeText, {
    x: textLeft + 8,
    y: badgeBarY + 3.5,
    size: 7,
    font: fontBold,
    color: darkNavy,
  });

  // Dynamic Content Flow System
  let currentY = boxY - 20; // 676
  let currentPageIndex = 1;

  const ensureSpace = (neededHeight: number) => {
    if (currentY - neededHeight < bottomMargin) {
      currentPageIndex++;
      currentPage = doc.addPage([595.28, 841.89]);
      drawTopRibbon(currentPage);
      drawFooter(currentPage, currentPageIndex);
      currentY = 780;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(38);
    currentY -= 6;
    currentPage.drawRectangle({
      x: leftMargin,
      y: currentY - 2,
      width: 3.5,
      height: 13,
      color: primaryBlue,
    });
    currentPage.drawText(cleanPdfText(title).toUpperCase(), {
      x: leftMargin + 9,
      y: currentY,
      size: 9.5,
      font: fontBold,
      color: titleColor,
    });
    currentY -= 16;
  };

  const drawParagraph = (
    text: string,
    font: PDFFont,
    fontSize: number,
    lineHeight: number,
    color: RGB,
    indent = 0,
    maxW = contentWidth
  ) => {
    const lines = wrapText(text, font, fontSize, maxW - indent);
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      currentPage.drawText(line, {
        x: leftMargin + indent,
        y: currentY,
        size: fontSize,
        font: font,
        color: color,
      });
      currentY -= lineHeight;
    }
  };

  // 1. Objetivo Profissional & Apresentação
  drawSectionTitle("Objetivo Profissional & Apresentação");
  const bio = cleanPdfText(
    data.bio ||
      `Jovem proativo e dedicado em busca de inserção e crescimento profissional na área de ${data.area || data.title} em Carutapera - MA. Disponibilidade para aprender novas funções, facilidade para trabalhar em equipe e compromisso com metas e pontualidade.`
  );
  drawParagraph(bio, fontRegular, 8.5, 12, bodyColor);
  currentY -= 6;

  // 2. Formação Acadêmica
  drawSectionTitle("Formação Acadêmica");
  const edus = Array.isArray(data.education) && data.education.length > 0
    ? data.education
    : [{ degree: "Ensino Médio Regular", institution: "Centro de Ensino Manoel Beckman", period: "Concluído" }];

  for (const edu of edus) {
    ensureSpace(28);
    const degree = cleanPdfText(edu.degree || "Ensino Médio");
    const institution = cleanPdfText(edu.institution || "Instituição de Ensino");
    const period = cleanPdfText(edu.period || "Carutapera - MA");

    // Bullet point dot
    currentPage.drawRectangle({
      x: leftMargin + 2,
      y: currentY + 2,
      width: 3,
      height: 3,
      color: primaryBlue,
    });

    // Degree title
    currentPage.drawText(degree, {
      x: leftMargin + 10,
      y: currentY,
      size: 8.8,
      font: fontBold,
      color: titleColor,
    });

    if (period) {
      const pW = fontRegular.widthOfTextAtSize(period, 8);
      currentPage.drawText(period, {
        x: leftMargin + contentWidth - pW,
        y: currentY,
        size: 8,
        font: fontRegular,
        color: mutedColor,
      });
    }
    currentY -= 12;

    // Institution line
    drawParagraph(institution, fontRegular, 8, 11, bodyColor, 10);
    currentY -= 4;
  }
  currentY -= 4;

  // 3. Cursos de Qualificação & Certificados
  const courses = Array.isArray(data.courses) ? data.courses.filter((c: any) => c.name || c.title) : [];
  if (courses.length > 0) {
    drawSectionTitle("Cursos de Qualificação & Certificados");
    for (const c of courses) {
      ensureSpace(24);
      const cTitle = cleanPdfText(c.name || c.title || "Curso de Qualificação");
      const cInst = cleanPdfText(c.institution || "");
      const cHours = cleanPdfText(c.hours ? `(${c.hours})` : "");
      const fullCourseLine = [cTitle, cInst, cHours].filter(Boolean).join("  —  ");

      currentPage.drawRectangle({
        x: leftMargin + 2,
        y: currentY + 2,
        width: 3,
        height: 3,
        color: primaryBlue,
      });

      drawParagraph(fullCourseLine, fontRegular, 8.2, 11.5, bodyColor, 10);
      currentY -= 3;
    }
    currentY -= 4;
  }

  // 4. Histórico / Experiência Profissional
  drawSectionTitle("Histórico / Experiência Profissional");
  const exps = Array.isArray(data.experiences) ? data.experiences.filter((x: any) => x.company || x.role) : [];
  if (exps.length > 0) {
    for (const exp of exps) {
      ensureSpace(34);
      const role = cleanPdfText(exp.role || "Cargo");
      const company = cleanPdfText(exp.company || "Empresa");
      const period = cleanPdfText(exp.period || "Período recente");

      currentPage.drawRectangle({
        x: leftMargin + 2,
        y: currentY + 2,
        width: 3,
        height: 3,
        color: primaryBlue,
      });

      // Role header
      currentPage.drawText(`${role}  |  ${company}`, {
        x: leftMargin + 10,
        y: currentY,
        size: 8.8,
        font: fontBold,
        color: titleColor,
      });

      if (period) {
        const pW = fontRegular.widthOfTextAtSize(period, 8);
        currentPage.drawText(period, {
          x: leftMargin + contentWidth - pW,
          y: currentY,
          size: 8,
          font: fontRegular,
          color: mutedColor,
        });
      }
      currentY -= 12;

      // Description
      if (exp.description) {
        drawParagraph(cleanPdfText(exp.description), fontRegular, 7.8, 11, bodyColor, 10);
      }
      currentY -= 5;
    }
  } else {
    ensureSpace(24);
    const starterBio =
      "Em busca da primeira oportunidade profissional (Primeiro Emprego / Jovem Aprendiz / Estágio). Dedicação total, rapidez no aprendizado, assiduidade e alto comprometimento com as atividades da empresa.";
    drawParagraph(starterBio, fontOblique, 8.2, 11.5, bodyColor, 6);
    currentY -= 4;
  }
  currentY -= 4;

  // 5. Competências & Habilidades
  const rawSkills: string[] = Array.isArray(data.skills)
    ? data.skills.map((s: any) => cleanPdfText(typeof s === "string" ? s : s.name)).filter(Boolean)
    : typeof data.skills === "string"
    ? data.skills.split(",").map((s: string) => cleanPdfText(s)).filter(Boolean)
    : ["Atendimento ao Cliente", "Informática Básica", "Trabalho em Equipe", "Organização", "Pontualidade"];

  if (rawSkills.length > 0) {
    drawSectionTitle("Competências & Habilidades (Hard & Soft Skills)");
    ensureSpace(24);

    let chipX = leftMargin;
    let chipY = currentY;

    for (const skill of rawSkills) {
      const textW = fontBold.widthOfTextAtSize(skill, 7.5);
      const chipW = textW + 14;

      if (chipX + chipW > leftMargin + contentWidth) {
        chipX = leftMargin;
        chipY -= 17;
        ensureSpace(24);
      }

      currentPage.drawRectangle({
        x: chipX,
        y: chipY - 1,
        width: chipW,
        height: 13,
        color: rgb(241 / 255, 245 / 255, 249 / 255),
        borderColor: rgb(203 / 255, 213 / 255, 225 / 255),
        borderWidth: 0.5,
      });

      currentPage.drawText(skill, {
        x: chipX + 7,
        y: chipY + 2.5,
        size: 7.5,
        font: fontBold,
        color: darkNavy,
      });

      chipX += chipW + 5;
    }

    currentY = chipY - 20;
  }

  // 6. Idiomas & Informações Complementares
  const langs = Array.isArray(data.languages) ? data.languages.filter((l: any) => l.name || l.language) : [];
  if (langs.length > 0 || data.shift_preference || (data.cnh && data.cnh !== "Nao possui")) {
    drawSectionTitle("Idiomas & Informações Complementares");
    if (langs.length > 0) {
      const langStr = langs.map((l: any) => `${cleanPdfText(l.name || l.language)} (${cleanPdfText(l.level || "Básico")})`).join("   •   ");
      drawParagraph(`Idiomas: ${langStr}`, fontRegular, 8, 11.5, bodyColor, 6);
      currentY -= 2;
    }
    const extraInfo = [
      data.shift_preference ? `Turno de preferência: ${cleanPdfText(data.shift_preference)}` : "",
      data.cnh && data.cnh !== "Nao possui" ? `Habilitação: ${cleanPdfText(data.cnh)}` : "",
      "Disponibilidade para início imediato no município de Carutapera - MA."
    ].filter(Boolean).join("   •   ");

    drawParagraph(extraInfo, fontRegular, 7.8, 11, mutedColor, 6);
  }

  // 7. If uploaded extra PDF attached, merge pages
  if (uploadedPdfBuffer && uploadedPdfBuffer.byteLength > 0) {
    try {
      const extraDoc = await PDFDocument.load(uploadedPdfBuffer);
      const copiedPages = await doc.copyPages(extraDoc, extraDoc.getPageIndices());
      for (const p of copiedPages) {
        doc.addPage(p);
      }
    } catch (mergeErr) {
      console.warn("Aviso ao anexar páginas adicionais ao PDF:", mergeErr);
    }
  }

  const pdfBytes = await doc.save();
  return pdfBytes;
}

export function downloadPdfBlob(bytes: Uint8Array, filename = "Curriculo_Juvrriculo.pdf") {
  const blob = new Blob([bytes as any], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
