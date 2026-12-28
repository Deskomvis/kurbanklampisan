import { jsPDF } from 'jspdf';
import { DigitalLetter, RtUnit } from '@/types/rwPortal';
import { formatTanggalIndo } from '@/lib/rwFormat';

export function downloadOfficialLetterPdf(letter: DigitalLetter, rtUnit?: RtUnit): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const rtCode = rtUnit?.code || letter.rtId.toUpperCase();

  // Kop Surat
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('PEMERINTAH KABUPATEN WONOGIRI', 105, 20, { align: 'center' });
  doc.text('KECAMATAN SELOGIRI — KELURAHAN KALIANCAR', 105, 26, { align: 'center' });
  doc.setFontSize(14);
  doc.text(`PENGURUS RW 10 / ${rtCode} DUSUN KLAMPISAN`, 105, 33, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Dusun Klampisan, Kel. Kaliancar, Kec. Selogiri, Kab. Wonogiri, Jawa Tengah 57652', 105, 39, {
    align: 'center',
  });

  // Garis ganda kop
  doc.setLineWidth(0.8);
  doc.line(20, 43, 190, 43);
  doc.setLineWidth(0.25);
  doc.line(20, 44.5, 190, 44.5);

  // Judul surat
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(letter.letterType.toUpperCase(), 105, 57, { align: 'center' });
  doc.setLineWidth(0.35);
  doc.line(58, 59, 152, 59);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(`Nomor: ${letter.letterNumber || '(Menunggu Penomoran RW)'}`, 105, 65, {
    align: 'center',
  });

  // Isi pembuka
  doc.text(
    `Yang bertanda tangan di bawah ini, Pengurus ${rtCode} dan RW 10 Dusun Klampisan, Kelurahan Kaliancar,`,
    22,
    80,
  );
  doc.text('Kecamatan Selogiri, Kabupaten Wonogiri, menerangkan dengan sebenarnya bahwa:', 22, 86);

  // Data pemohon
  const rows: [string, string][] = [
    ['Nama Lengkap', letter.applicantName],
    ['NIK (4 Digit Akhir)', `************${letter.nikLast4 || '----'}`],
    ['Alamat / Lingkungan', `${letter.address || '-'} (${rtCode} / RW 10)`],
    ['No. Telepon / WA', letter.phone || '-'],
    ['Keperluan', letter.purpose],
  ];

  let y = 98;
  rows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 28, y);
    doc.setFont('helvetica', 'normal');
    doc.text(':', 78, y);
    const wrapped = doc.splitTextToSize(value, 105);
    doc.text(wrapped, 82, y);
    y += Math.max(8, wrapped.length * 6 + 2);
  });

  // Penutup
  y += 6;
  const closing =
    'Demikian surat pengantar ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya. Apabila di kemudian hari terdapat kekeliruan, akan dilakukan perbaikan sesuai ketentuan yang berlaku.';
  const wrappedClosing = doc.splitTextToSize(closing, 166);
  doc.text(wrappedClosing, 22, y);

  // Tanggal
  y += wrappedClosing.length * 6 + 12;
  const issuedDate = (letter.rwApprovedAt || letter.updatedAt || new Date().toISOString()).slice(0, 10);
  doc.text(`Klampisan, ${formatTanggalIndo(issuedDate)}`, 125, y);

  // Blok tanda tangan berjenjang
  y += 10;
  doc.setFont('helvetica', 'normal');
  doc.text('Mengetahui,', 45, y, { align: 'center' });
  doc.text('Menyetujui,', 155, y, { align: 'center' });

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text(`Ketua ${rtCode}`, 45, y, { align: 'center' });
  doc.text('Ketua RW 10', 155, y, { align: 'center' });

  // Stempel digital
  y += 14;
  doc.setFontSize(8.5);
  doc.setDrawColor(6, 122, 77);
  doc.setTextColor(6, 122, 77);

  if (letter.rtApprovedAt) {
    doc.roundedRect(23, y - 6, 44, 14, 2, 2);
    doc.text('DISETUJUI DIGITAL RT', 45, y, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text(formatTanggalIndo(letter.rtApprovedAt.slice(0, 10)), 45, y + 5, { align: 'center' });
  }
  doc.setFont('helvetica', 'bold');
  if (letter.rwApprovedAt) {
    doc.roundedRect(133, y - 6, 44, 14, 2, 2);
    doc.text('DISETUJUI DIGITAL RW', 155, y, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text(formatTanggalIndo(letter.rwApprovedAt.slice(0, 10)), 155, y + 5, { align: 'center' });
  }

  doc.setTextColor(20, 20, 20);
  doc.setDrawColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  y += 18;
  doc.text(letter.rtApprovedBy || `(Ketua ${rtCode})`, 45, y, { align: 'center' });
  doc.text(letter.rwApprovedBy || '(Ketua RW 10)', 155, y, { align: 'center' });

  // Footer verifikasi
  doc.setLineWidth(0.2);
  doc.line(20, 268, 190, 268);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(90, 90, 90);
  doc.text(
    `Dokumen digital resmi Portal RW 10 Klampisan · Kode Verifikasi: ${letter.verificationCode}`,
    105,
    274,
    { align: 'center' },
  );
  doc.text(
    'Dicetak dari layanan administrasi online Dusun Klampisan (klampisan.com)',
    105,
    279,
    { align: 'center' },
  );

  const safeName = letter.applicantName.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
  const safeNo = (letter.verificationCode || 'draft').toLowerCase();
  doc.save(`surat-${safeNo}-${safeName}.pdf`);
}
