import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { CERT_DISCLAIMER, config } from '../config';

export interface CertPdfInput {
  certificateId: string;
  fullName: string;
  tier: string;
  title: string;
  wpm: number;
  accuracy: number;
  durationSeconds: number;
  issuedAt: Date;
  revoked?: boolean;
}

export async function generateCertificatePdfBuffer(cert: CertPdfInput): Promise<Buffer> {
  const verifyUrl = `${config.publicAppUrl.replace(/\/$/, '')}/verify/${encodeURIComponent(cert.certificateId)}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    margin: 1,
    width: 180,
    color: { dark: '#0b1533', light: '#ffffff' },
  });
  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 0,
      info: {
        Title: `Typing Pro Certificate - ${cert.certificateId}`,
        Author: 'Typing Pro',
        Subject: `${cert.tier} Typing Skill Assessment Certificate`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const w = doc.page.width; // ~841.89
    const h = doc.page.height; // ~595.28

    // Rich deep navy background
    doc.rect(0, 0, w, h).fill('#070f26');

    // Subtle geometric accent corners
    doc.save();
    doc.fillColor('#11204a').opacity(0.65);
    doc.polygon([0, 0], [220, 0], [0, 200]).fill();
    doc.polygon([w, 0], [w - 220, 0], [w, 200]).fill();
    doc.polygon([0, h], [220, h], [0, h - 200]).fill();
    doc.polygon([w, h], [w - 220, h], [w, h - 200]).fill();
    doc.restore();

    // Subtle purple glow band
    doc.save();
    doc.fillColor('#7c3aed').opacity(0.08);
    doc.circle(w / 2, h / 2 - 40, 220).fill();
    doc.restore();

    // Double executive gold border
    doc.lineWidth(3).strokeColor('#d4a843').rect(24, 24, w - 48, h - 48).stroke();
    doc.lineWidth(1).strokeColor('#f3d680').rect(34, 34, w - 68, h - 68).stroke();

    // Corner ornamental squares
    const corners = [
      [24, 24],
      [w - 40, 24],
      [24, h - 40],
      [w - 40, h - 40],
    ];
    for (const [cx, cy] of corners) {
      doc.rect(cx, cy, 16, 16).fill('#d4a843');
    }

    // Top logo emblem
    doc.roundedRect(w / 2 - 22, 54, 44, 44, 10).fill('#7c3aed');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(18).text('TP', w / 2 - 22, 68, {
      width: 44,
      align: 'center',
    });

    doc.fillColor('#cbd5e1').font('Helvetica-Bold').fontSize(10).text('TYPING PRO  •  SKILL ASSESSMENT', 0, 108, {
      width: w,
      align: 'center',
      characterSpacing: 3,
    });

    // Main title
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(31).text('CERTIFICATE OF ACHIEVEMENT', 0, 130, {
      width: w,
      align: 'center',
      characterSpacing: 1.5,
    });

    // Tier medal pill
    const tierColors: Record<string, string> = {
      BRONZE: '#cd7f32',
      SILVER: '#94a3b8',
      GOLD: '#d4a843',
      PLATINUM: '#38bdf8',
      DIAMOND: '#a78bfa',
    };
    const tierColor = tierColors[cert.tier] || '#d4a843';
    doc.roundedRect(w / 2 - 115, 174, 230, 30, 15).fill(tierColor);
    doc.fillColor('#070f26').font('Helvetica-Bold').fontSize(12).text(`${cert.tier} LEVEL  •  ${cert.title.toUpperCase()}`, w / 2 - 115, 183, {
      width: 230,
      align: 'center',
    });

    // Recipient intro & name
    doc.fillColor('#94a3b8').font('Helvetica').fontSize(12).text('This certifies that', 0, 224, {
      width: w,
      align: 'center',
    });

    doc.fillColor('#f8d97c').font('Helvetica-Bold').fontSize(36).text(cert.fullName, 60, 246, {
      width: w - 120,
      align: 'center',
    });

    // Underline under name
    doc.lineWidth(1.2).strokeColor('#d4a843').moveTo(w / 2 - 200, 294).lineTo(w / 2 + 200, 294).stroke();

    doc.fillColor('#e2e8f0').font('Helvetica').fontSize(13).text(
      `has successfully completed the official anti-cheating ${cert.tier} Typing Speed Assessment`,
      80,
      308,
      { width: w - 160, align: 'center' },
    );

    // Metrics bar
    const metricsY = 342;
    const boxW = 148;
    const gap = 18;
    const startX = (w - (boxW * 4 + gap * 3)) / 2;
    const metrics = [
      { label: 'NET SPEED', value: `${cert.wpm.toFixed(1)} WPM` },
      { label: 'ACCURACY', value: `${cert.accuracy.toFixed(1)}%` },
      { label: 'DURATION', value: `${cert.durationSeconds} sec` },
      { label: 'ISSUED ON', value: cert.issuedAt.toISOString().slice(0, 10) },
    ];

    metrics.forEach((m, i) => {
      const bx = startX + i * (boxW + gap);
      doc.roundedRect(bx, metricsY, boxW, 64, 8).fillAndStroke('#0f1d42', '#2d4b8c');
      doc.fillColor('#94a3b8').font('Helvetica-Bold').fontSize(8.5).text(m.label, bx, metricsY + 14, {
        width: boxW,
        align: 'center',
        characterSpacing: 1.5,
      });
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(17).text(m.value, bx, metricsY + 32, {
        width: boxW,
        align: 'center',
      });
    });

    // Signature block (left)
    doc.lineWidth(1).strokeColor('#d4a843').moveTo(86, 480).lineTo(296, 480).stroke();
    doc.fillColor('#f8d97c').font('Helvetica-Oblique').fontSize(20).text('Akshay Avula', 86, 452, {
      width: 210,
      align: 'center',
    });
    doc.fillColor('#e2e8f0').font('Helvetica-Bold').fontSize(10).text('Akshay Avula', 86, 487, {
      width: 210,
      align: 'center',
    });
    doc.fillColor('#94a3b8').font('Helvetica').fontSize(8.5).text('Founder & Authorized Signatory, Typing Pro', 70, 502, {
      width: 242,
      align: 'center',
    });

    // Center ID & verification seal
    doc.fillColor('#d4a843').font('Helvetica-Bold').fontSize(9).text('UNIQUE CERTIFICATE ID', w / 2 - 120, 446, {
      width: 240,
      align: 'center',
      characterSpacing: 1.5,
    });
    doc.roundedRect(w / 2 - 100, 462, 200, 30, 6).fillAndStroke('#0f1d42', '#d4a843');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(13).text(cert.certificateId, w / 2 - 100, 471, {
      width: 200,
      align: 'center',
    });
    doc.fillColor('#94a3b8').font('Helvetica').fontSize(7.5).text(`Verify at ${config.publicAppUrl}/verify/${cert.certificateId}`, w / 2 - 160, 498, {
      width: 320,
      align: 'center',
    });

    // QR Code (right)
    doc.roundedRect(w - 178, 424, 96, 96, 8).fill('#ffffff');
    doc.image(qrBuffer, w - 172, 430, { width: 84, height: 84 });
    doc.fillColor('#94a3b8').font('Helvetica').fontSize(7.5).text('Scan to verify', w - 180, 524, {
      width: 100,
      align: 'center',
    });

    // Revoked watermark if applicable
    if (cert.revoked) {
      doc.save();
      doc.rotate(-22, { origin: [w / 2, h / 2] });
      doc.fillColor('#ef4444').opacity(0.32).font('Helvetica-Bold').fontSize(96).text('REVOKED', w / 2 - 260, h / 2 - 48, {
        width: 520,
        align: 'center',
      });
      doc.restore();
    }

    // Disclaimer footer
    doc.fillColor('#64748b').font('Helvetica').fontSize(7.2).text(CERT_DISCLAIMER, 56, h - 52, {
      width: w - 112,
      align: 'center',
    });

    doc.end();
  });
}
