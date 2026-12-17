import PDFDocument from 'pdfkit';

/**
 * Stream an Indian GST-compliant PDF invoice for the given Order.
 */
export const streamOrderInvoicePdf = (order, res) => {
  const doc = new PDFDocument({ margin: 45, size: 'A4' });

  const invoiceNo = `INV-${order.orderNumber}`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${invoiceNo}.pdf"`);

  doc.pipe(res);

  const storeName = process.env.STORE_NAME || 'TRYON Studio Home Appliances Pvt. Ltd.';
  const storeAddress =
    process.env.STORE_ADDRESS || '100 Feet Road, Indiranagar, Bengaluru, Karnataka - 560038, India';
  const storeGstin = process.env.STORE_GSTIN || '29AABCT1234F1Z5';

  // Header
  doc.fontSize(18).font('Helvetica-Bold').text(storeName, { align: 'left' });
  doc.fontSize(9).font('Helvetica').fillColor('#555555').text(storeAddress);
  doc.text(`GSTIN: ${storeGstin}`);

  doc.moveUp(2.5);
  doc.fontSize(16).font('Helvetica-Bold').fillColor('#111111').text('TAX INVOICE', { align: 'right' });
  doc.fontSize(9).font('Helvetica').fillColor('#555555').text(`Invoice No: ${invoiceNo}`, { align: 'right' });
  doc.text(`Order ID: ${order.orderNumber}`, { align: 'right' });
  doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, { align: 'right' });

  doc.moveDown(1.5);
  doc.strokeColor('#e5e5e5').lineWidth(1).moveTo(45, doc.y).lineTo(550, doc.y).stroke();
  doc.moveDown(1);

  // Billing / Shipping Customer Details
  const addr = order.shippingAddress || {};
  doc.fontSize(10).font('Helvetica-Bold').fillColor('#111111').text('Bill To / Ship To:');
  doc.fontSize(9).font('Helvetica').fillColor('#333333');
  doc.text(addr.fullName || 'Customer');
  doc.text([addr.houseNumber, addr.street].filter(Boolean).join(', ') || addr.addressLine1 || '');
  doc.text(
    `${addr.city || ''}${addr.district ? `, ${addr.district}` : ''}, ${addr.state || ''} - ${
      addr.pincode || ''
    }`
  );
  doc.text(`Mobile: ${addr.phone || ''}`);
  doc.text(`Payment Method: ${order.paymentMethod} (${order.paymentStatus})`);

  doc.moveDown(1.2);

  // Table Header
  const tableTop = doc.y;
  doc.rect(45, tableTop, 505, 22).fill('#f5f5f5');
  doc.fillColor('#111111').font('Helvetica-Bold').fontSize(9);
  doc.text('Item', 52, tableTop + 6, { width: 210 });
  doc.text('Qty', 270, tableTop + 6, { width: 40, align: 'right' });
  doc.text('Unit Price', 320, tableTop + 6, { width: 70, align: 'right' });
  doc.text('GST (18%)', 400, tableTop + 6, { width: 65, align: 'right' });
  doc.text('Total', 475, tableTop + 6, { width: 68, align: 'right' });

  let y = tableTop + 28;
  doc.font('Helvetica').fontSize(9).fillColor('#333333');

  let totalTaxable = 0;
  let totalGst = 0;

  for (const item of order.items || []) {
    // Inclusive GST 18% breakdown
    const lineTotal = Number(item.subtotal || item.unitPrice * item.quantity);
    const taxable = Number((lineTotal / 1.18).toFixed(2));
    const gst = Number((lineTotal - taxable).toFixed(2));
    totalTaxable += taxable;
    totalGst += gst;

    doc.text(`${item.name} (${item.sku})`, 52, y, { width: 210 });
    doc.text(String(item.quantity), 270, y, { width: 40, align: 'right' });
    doc.text(`$${Number(item.unitPrice).toFixed(2)}`, 320, y, { width: 70, align: 'right' });
    doc.text(`$${gst.toFixed(2)}`, 400, y, { width: 65, align: 'right' });
    doc.text(`$${lineTotal.toFixed(2)}`, 475, y, { width: 68, align: 'right' });

    y += 22;
    if (y > 700) {
      doc.addPage();
      y = 50;
    }
  }

  doc.moveTo(45, y + 6).lineTo(550, y + 6).strokeColor('#e5e5e5').stroke();
  y += 16;

  // Tax & Grand Total Breakdown
  const cgst = (totalGst / 2).toFixed(2);
  const sgst = (totalGst / 2).toFixed(2);

  const summaryRows = [
    ['Taxable Value', `$${totalTaxable.toFixed(2)}`],
    ['CGST (9%)', `$${cgst}`],
    ['SGST (9%)', `$${sgst}`],
    ['Delivery Charges', order.deliveryCharges === 0 ? 'Free' : `$${Number(order.deliveryCharges).toFixed(2)}`],
  ];

  if (order.couponDiscount > 0) {
    summaryRows.push([`Coupon (${order.couponCode})`, `-$${Number(order.couponDiscount).toFixed(2)}`]);
  }

  doc.fontSize(9).font('Helvetica').fillColor('#444444');
  for (const [label, val] of summaryRows) {
    doc.text(label, 350, y, { width: 115, align: 'right' });
    doc.text(val, 475, y, { width: 68, align: 'right' });
    y += 16;
  }

  y += 4;
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#111111');
  doc.text('Grand Total', 350, y, { width: 115, align: 'right' });
  doc.text(`$${Number(order.finalTotal).toFixed(2)}`, 475, y, { width: 68, align: 'right' });

  doc.moveDown(3);
  doc.fontSize(8).font('Helvetica').fillColor('#777777').text(
    'This is a computer-generated GST tax invoice. Thank you for shopping with TRYON Studio.',
    45,
    760,
    { align: 'center', width: 505 }
  );

  doc.end();
};
