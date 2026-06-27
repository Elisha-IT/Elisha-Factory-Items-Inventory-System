const PDFDocument = require('pdfkit')
const moment = require('moment')

const COMPANY = {
  name: 'InvTrack Inventory System',
  address: '123 Main Street, Colombo, Sri Lanka',
  phone: '+94 11 234 5678',
  email: 'info@invtrack.lk',
  taxId: 'TAX-12345',
}

const COLORS = {
  primary: '#7c3aed',
  green: '#22c55e',
  red: '#ef4444',
  yellow: '#eab308',
  text: '#1e293b',
  muted: '#64748b',
  light: '#f1f5f9',
  border: '#e2e8f0',
}

const formatLKR = (amount) => {
  const num = parseFloat(amount) || 0
  return `Rs. ${num.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const generateHeader = (doc, title, subtitle) => {
  doc.rect(0, 0, doc.page.width, 8).fill(COLORS.primary)

  doc
    .fillColor(COLORS.text)
    .fontSize(20)
    .font('Helvetica-Bold')
    .text(COMPANY.name, 50, 25)

  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor(COLORS.muted)
    .text(COMPANY.address, 50, 50)
    .text(`Phone: ${COMPANY.phone} | Email: ${COMPANY.email}`, 50, 62)

  doc
    .fontSize(22)
    .fillColor(COLORS.primary)
    .font('Helvetica-Bold')
    .text(title, 350, 25, { width: 200, align: 'right' })

  if (subtitle) {
    doc
      .fontSize(10)
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .text(subtitle, 350, 50, { width: 200, align: 'right' })
  }

  doc
    .fontSize(9)
    .fillColor(COLORS.muted)
    .text(`Generated: ${moment().format('MMM DD, YYYY HH:mm')}`, 350, 65, { width: 200, align: 'right' })

  doc
    .moveTo(50, 90)
    .lineTo(550, 90)
    .strokeColor(COLORS.border)
    .lineWidth(1)
    .stroke()

  return 100
}

const generateFooter = (doc) => {
  const pageBottom = doc.page.height - 50

  doc
    .moveTo(50, pageBottom - 10)
    .lineTo(550, pageBottom - 10)
    .strokeColor(COLORS.border)
    .lineWidth(0.5)
    .stroke()

  doc
    .fontSize(8)
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .text(
      `${COMPANY.name} | ${COMPANY.email}`,
      50,
      pageBottom,
      { width: 500, align: 'center' }
    )
}

const drawInfoBox = (doc, x, y, label, value, color = COLORS.text) => {
  doc
    .fontSize(8)
    .fillColor(COLORS.muted)
    .font('Helvetica')
    .text(label.toUpperCase(), x, y)

  doc
    .fontSize(11)
    .fillColor(color)
    .font('Helvetica-Bold')
    .text(value || 'N/A', x, y + 12)
}

// ─── Generate GRN PDF ────────────────────────────────────────────────────
exports.generateGRNPDF = (grn) => {
  return new Promise((resolve, reject) => {
    try {
      console.log('🔵 Generating GRN PDF for:', grn.grnNumber)

      const doc = new PDFDocument({ size: 'A4', margin: 50 })
      const chunks = []

      doc.on('data', chunk => chunks.push(chunk))
      doc.on('end', () => {
        console.log('✅ GRN PDF generated successfully')
        resolve(Buffer.concat(chunks))
      })
      doc.on('error', (err) => {
        console.error('❌ GRN PDF error:', err)
        reject(err)
      })

      let y = generateHeader(doc, 'GRN', 'Goods Received Note')

      doc.roundedRect(50, y, 200, 30, 5).fillAndStroke(COLORS.primary, COLORS.primary)
      doc.fontSize(14).fillColor('white').font('Helvetica-Bold')
        .text(grn.grnNumber, 50, y + 8, { width: 200, align: 'center' })

      const statusColor = grn.status === 'Approved' ? COLORS.green :
                          grn.status === 'Pending' ? COLORS.yellow : COLORS.red
      doc.roundedRect(450, y, 100, 30, 5).fillAndStroke(statusColor, statusColor)
      doc.fontSize(12).fillColor('white').font('Helvetica-Bold')
        .text(grn.status.toUpperCase(), 450, y + 10, { width: 100, align: 'center' })

      y += 50

      drawInfoBox(doc, 50, y, 'Received Date', moment(grn.receivedDate).format('DD MMM YYYY'))
      drawInfoBox(doc, 200, y, 'Received By', grn.receivedBy)
      drawInfoBox(doc, 350, y, 'Invoice No', grn.invoiceNumber || 'N/A')
      drawInfoBox(doc, 480, y, 'PO Reference', grn.poReference || 'N/A')

      y += 50

      // Supplier
      doc.roundedRect(50, y, 500, 60, 5).fillAndStroke(COLORS.light, COLORS.border)
      doc.fontSize(9).fillColor(COLORS.muted).font('Helvetica-Bold')
        .text('SUPPLIER INFORMATION', 60, y + 8)
      doc.fontSize(14).fillColor(COLORS.text).font('Helvetica-Bold')
        .text(grn.supplierName || 'N/A', 60, y + 22)

      if (grn.supplier?.contact) {
        doc.fontSize(9).fillColor(COLORS.muted).font('Helvetica')
          .text(`Contact: ${grn.supplier.contact}`, 60, y + 42)
        if (grn.supplier.phone) {
          doc.text(`Phone: ${grn.supplier.phone}`, 250, y + 42)
        }
      }

      y += 80

      // Items Table Header
      doc.rect(50, y, 500, 25).fill(COLORS.primary)
      doc.fontSize(9).fillColor('white').font('Helvetica-Bold')
        .text('#', 55, y + 8, { width: 25 })
        .text('CODE', 80, y + 8, { width: 60 })
        .text('ITEM NAME', 140, y + 8, { width: 180 })
        .text('QTY', 320, y + 8, { width: 40, align: 'right' })
        .text('UNIT', 360, y + 8, { width: 40, align: 'center' })
        .text('UNIT PRICE', 400, y + 8, { width: 70, align: 'right' })
        .text('TOTAL', 470, y + 8, { width: 75, align: 'right' })

      y += 25

      ;(grn.items || []).forEach((item, idx) => {
        const rowColor = idx % 2 === 0 ? '#ffffff' : '#f8fafc'
        doc.rect(50, y, 500, 22).fill(rowColor)

        doc.fontSize(9).fillColor(COLORS.text).font('Helvetica')
          .text(`${idx + 1}`, 55, y + 7, { width: 25 })
          .text(item.materialCode || '', 80, y + 7, { width: 60 })
          .text(item.materialName || '', 140, y + 7, { width: 180 })
          .text(`${item.quantity || 0}`, 320, y + 7, { width: 40, align: 'right' })
          .text(item.unit || '', 360, y + 7, { width: 40, align: 'center' })
          .text(formatLKR(item.unitPrice), 400, y + 7, { width: 70, align: 'right' })
          .fillColor(COLORS.green).font('Helvetica-Bold')
          .text(formatLKR(item.total), 470, y + 7, { width: 75, align: 'right' })

        y += 22

        if (y > 700) {
          doc.addPage()
          y = 50
        }
      })

      // Totals
      y += 10
      const totalsX = 350

      doc.fontSize(10).fillColor(COLORS.muted).font('Helvetica')
        .text('Subtotal:', totalsX, y, { width: 100, align: 'right' })
        .fillColor(COLORS.text).font('Helvetica-Bold')
        .text(formatLKR(grn.subtotal), totalsX + 100, y, { width: 100, align: 'right' })

      y += 18

      if ((grn.tax || 0) > 0) {
        doc.font('Helvetica').fillColor(COLORS.muted)
          .text('Tax:', totalsX, y, { width: 100, align: 'right' })
          .fillColor(COLORS.text).font('Helvetica-Bold')
          .text(formatLKR(grn.tax), totalsX + 100, y, { width: 100, align: 'right' })
        y += 18
      }

      doc.rect(totalsX, y, 200, 30).fill(COLORS.primary)
      doc.fontSize(12).fillColor('white').font('Helvetica-Bold')
        .text('GRAND TOTAL:', totalsX + 10, y + 10, { width: 100 })
        .fontSize(14)
        .text(formatLKR(grn.total), totalsX + 100, y + 8, { width: 90, align: 'right' })

      y += 50

      if (grn.remarks) {
        doc.fontSize(9).fillColor(COLORS.muted).font('Helvetica-Bold')
          .text('REMARKS:', 50, y)
        doc.fontSize(10).fillColor(COLORS.text).font('Helvetica')
          .text(grn.remarks, 50, y + 15, { width: 500 })
      }

      generateFooter(doc)
      doc.end()
    } catch (error) {
      console.error('❌ GRN PDF Generation Error:', error)
      reject(error)
    }
  })
}

// ─── Generate Issuing PDF (Invoice) ──────────────────────────────────────
exports.generateIssuingPDF = (issuing) => {
  return new Promise((resolve, reject) => {
    try {
      console.log('🔵 Generating Issuing PDF for:', issuing.issueNumber)
      console.log('   Type:', issuing.issueType)
      console.log('   Items:', issuing.items?.length)

      const doc = new PDFDocument({ size: 'A4', margin: 50 })
      const chunks = []

      doc.on('data', chunk => chunks.push(chunk))
      doc.on('end', () => {
        console.log('✅ Issuing PDF generated successfully')
        resolve(Buffer.concat(chunks))
      })
      doc.on('error', (err) => {
        console.error('❌ Issuing PDF error:', err)
        reject(err)
      })

      const isCustomer = issuing.issueType === 'Customer'
      let y = generateHeader(doc,
        isCustomer ? 'INVOICE' : 'ISSUE NOTE',
        isCustomer ? 'Customer Sales Invoice' : 'Internal Issuing'
      )

      // Issue Number Badge
      doc.roundedRect(50, y, 200, 30, 5).fillAndStroke(COLORS.primary, COLORS.primary)
      doc.fontSize(14).fillColor('white').font('Helvetica-Bold')
        .text(issuing.issueNumber, 50, y + 8, { width: 200, align: 'center' })

      const statusColor = issuing.status === 'Approved' ? COLORS.green :
                          issuing.status === 'Pending' ? COLORS.yellow : COLORS.red
      doc.roundedRect(450, y, 100, 30, 5).fillAndStroke(statusColor, statusColor)
      doc.fontSize(12).fillColor('white').font('Helvetica-Bold')
        .text(issuing.status.toUpperCase(), 450, y + 10, { width: 100, align: 'center' })

      y += 50

      // Info Grid
      drawInfoBox(doc, 50, y, 'Issue Date', moment(issuing.issueDate).format('DD MMM YYYY'))

      if (isCustomer) {
        drawInfoBox(doc, 200, y, 'Invoice No', issuing.invoiceNumber || 'N/A')
        if (issuing.dueDate) {
          drawInfoBox(doc, 350, y, 'Due Date', moment(issuing.dueDate).format('DD MMM YYYY'), COLORS.red)
        }
      } else {
        drawInfoBox(doc, 200, y, 'Issued To', issuing.issuedTo || 'N/A')
        drawInfoBox(doc, 350, y, 'Department', issuing.department || 'N/A')
      }

      y += 50

      // Customer/Recipient Info Box
      doc.roundedRect(50, y, 500, 60, 5).fillAndStroke(COLORS.light, COLORS.border)
      doc.fontSize(9).fillColor(COLORS.muted).font('Helvetica-Bold')
        .text(isCustomer ? 'BILL TO' : 'ISSUED TO', 60, y + 8)

      const recipientName = isCustomer
        ? (issuing.customerName || 'N/A')
        : `${issuing.issuedTo || 'N/A'} (${issuing.department || ''})`

      doc.fontSize(14).fillColor(COLORS.text).font('Helvetica-Bold')
        .text(recipientName, 60, y + 22)

      if (isCustomer && issuing.customer && typeof issuing.customer === 'object') {
        doc.fontSize(9).fillColor(COLORS.muted).font('Helvetica')
        if (issuing.customer.contact) {
          doc.text(`Contact: ${issuing.customer.contact}`, 60, y + 42)
        }
        if (issuing.customer.phone) {
          doc.text(`Phone: ${issuing.customer.phone}`, 250, y + 42)
        }
      }

      y += 80

      // Items Table
      doc.rect(50, y, 500, 25).fill(COLORS.primary)
      doc.fontSize(9).fillColor('white').font('Helvetica-Bold')
        .text('#', 55, y + 8, { width: 25 })
        .text('CODE', 80, y + 8, { width: 60 })
        .text('ITEM NAME', 140, y + 8, { width: 180 })
        .text('QTY', 320, y + 8, { width: 40, align: 'right' })
        .text('UNIT', 360, y + 8, { width: 40, align: 'center' })
        .text('UNIT PRICE', 400, y + 8, { width: 70, align: 'right' })
        .text('TOTAL', 470, y + 8, { width: 75, align: 'right' })

      y += 25

      ;(issuing.items || []).forEach((item, idx) => {
        const rowColor = idx % 2 === 0 ? '#ffffff' : '#f8fafc'
        doc.rect(50, y, 500, 22).fill(rowColor)

        doc.fontSize(9).fillColor(COLORS.text).font('Helvetica')
          .text(`${idx + 1}`, 55, y + 7, { width: 25 })
          .text(item.materialCode || '', 80, y + 7, { width: 60 })
          .text(item.materialName || '', 140, y + 7, { width: 180 })
          .text(`${item.quantity || 0}`, 320, y + 7, { width: 40, align: 'right' })
          .text(item.unit || '', 360, y + 7, { width: 40, align: 'center' })
          .text(formatLKR(item.unitPrice), 400, y + 7, { width: 70, align: 'right' })
          .fillColor(COLORS.green).font('Helvetica-Bold')
          .text(formatLKR(item.total), 470, y + 7, { width: 75, align: 'right' })

        y += 22

        if (y > 700) {
          doc.addPage()
          y = 50
        }
      })

      // Totals
      y += 10
      const totalsX = 350

      doc.fontSize(10).fillColor(COLORS.muted).font('Helvetica')
        .text('Subtotal:', totalsX, y, { width: 100, align: 'right' })
        .fillColor(COLORS.text).font('Helvetica-Bold')
        .text(formatLKR(issuing.subtotal), totalsX + 100, y, { width: 100, align: 'right' })

      y += 18

      if ((issuing.tax || 0) > 0) {
        doc.font('Helvetica').fillColor(COLORS.muted)
          .text('Tax:', totalsX, y, { width: 100, align: 'right' })
          .fillColor(COLORS.text).font('Helvetica-Bold')
          .text(formatLKR(issuing.tax), totalsX + 100, y, { width: 100, align: 'right' })
        y += 18
      }

      if ((issuing.discount || 0) > 0) {
        doc.font('Helvetica').fillColor(COLORS.muted)
          .text('Discount:', totalsX, y, { width: 100, align: 'right' })
          .fillColor(COLORS.red).font('Helvetica-Bold')
          .text(`-${formatLKR(issuing.discount)}`, totalsX + 100, y, { width: 100, align: 'right' })
        y += 18
      }

      doc.rect(totalsX, y, 200, 30).fill(COLORS.primary)
      doc.fontSize(12).fillColor('white').font('Helvetica-Bold')
        .text('GRAND TOTAL:', totalsX + 10, y + 10, { width: 100 })
        .fontSize(14)
        .text(formatLKR(issuing.total), totalsX + 100, y + 8, { width: 90, align: 'right' })

      y += 50

      // Payment Info (Customer only)
      if (isCustomer && ((issuing.amountPaid || 0) > 0 || (issuing.balanceAmount || 0) > 0)) {
        y += 10

        if (y > 650) {
          doc.addPage()
          y = 50
        }

        doc.rect(50, y, 500, 60).fillAndStroke(COLORS.light, COLORS.border)

        doc.fontSize(9).fillColor(COLORS.muted).font('Helvetica-Bold')
          .text('PAYMENT SUMMARY', 60, y + 8)

        drawInfoBox(doc, 60, y + 25, 'Paid', formatLKR(issuing.amountPaid), COLORS.green)
        drawInfoBox(doc, 220, y + 25, 'Pending', formatLKR(issuing.amountPending || 0), COLORS.yellow)
        drawInfoBox(doc, 380, y + 25, 'Outstanding', formatLKR(issuing.balanceAmount || 0), COLORS.red)
      }

      // Remarks
      if (issuing.remarks) {
        y += 70
        if (y > 700) {
          doc.addPage()
          y = 50
        }
        doc.fontSize(9).fillColor(COLORS.muted).font('Helvetica-Bold')
          .text('REMARKS:', 50, y)
        doc.fontSize(10).fillColor(COLORS.text).font('Helvetica')
          .text(issuing.remarks, 50, y + 15, { width: 500 })
      }

      generateFooter(doc)
      doc.end()
    } catch (error) {
      console.error('❌ Issuing PDF Generation Error:', error)
      reject(error)
    }
  })
}

// ─── Generate Inventory PDF (Same as before) ─────────────────────────────
exports.generateInventoryPDF = (inventory, summary) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50, layout: 'landscape' })
      const chunks = []

      doc.on('data', chunk => chunks.push(chunk))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)

      let y = generateHeader(doc, 'INVENTORY REPORT', 'Stock Status Overview')

      const cardWidth = 175
      const cards = [
        { label: 'Total Items', value: summary.totalMaterials, color: COLORS.primary },
        { label: 'In Stock', value: summary.goodCount, color: COLORS.green },
        { label: 'Low Stock', value: summary.lowCount, color: COLORS.yellow },
        { label: 'Out of Stock', value: summary.outCount, color: COLORS.red },
      ]

      cards.forEach((card, idx) => {
        const x = 50 + (idx * (cardWidth + 10))
        doc.roundedRect(x, y, cardWidth, 50, 5).fillAndStroke(card.color, card.color)
        doc.fontSize(9).fillColor('white').font('Helvetica')
          .text(card.label.toUpperCase(), x + 10, y + 10)
          .fontSize(24).font('Helvetica-Bold')
          .text(`${card.value}`, x + 10, y + 22)
      })

      y += 70

      doc.rect(50, y, 730, 25).fill(COLORS.primary)
      doc.fontSize(9).fillColor('white').font('Helvetica-Bold')
        .text('CODE', 55, y + 8, { width: 70 })
        .text('ITEM NAME', 125, y + 8, { width: 200 })
        .text('CATEGORY', 325, y + 8, { width: 100 })
        .text('IN', 425, y + 8, { width: 50, align: 'right' })
        .text('OUT', 475, y + 8, { width: 50, align: 'right' })
        .text('RETURNS', 525, y + 8, { width: 60, align: 'right' })
        .text('CURRENT', 585, y + 8, { width: 60, align: 'right' })
        .text('REORDER', 645, y + 8, { width: 60, align: 'right' })
        .text('STATUS', 705, y + 8, { width: 70, align: 'center' })

      y += 25

      inventory.forEach((item, idx) => {
        const rowColor = idx % 2 === 0 ? '#ffffff' : '#f8fafc'
        doc.rect(50, y, 730, 22).fill(rowColor)

        const statusColors = {
          good: COLORS.green,
          low: COLORS.yellow,
          out: COLORS.red,
        }
        const statusLabels = {
          good: 'IN STOCK',
          low: 'LOW',
          out: 'OUT',
        }

        doc.fontSize(8).fillColor(COLORS.text).font('Helvetica')
          .text(item.code, 55, y + 7, { width: 70 })
          .text(item.name, 125, y + 7, { width: 200 })
          .text(item.category, 325, y + 7, { width: 100 })
          .fillColor(COLORS.green).font('Helvetica-Bold')
          .text(`${item.stockIn}`, 425, y + 7, { width: 50, align: 'right' })
          .fillColor(COLORS.red)
          .text(`${item.stockOut}`, 475, y + 7, { width: 50, align: 'right' })
          .fillColor(COLORS.yellow)
          .text(`${item.returns}`, 525, y + 7, { width: 60, align: 'right' })
          .fillColor(COLORS.text).fontSize(10)
          .text(`${item.currentStock}`, 585, y + 7, { width: 60, align: 'right' })
          .fontSize(8).fillColor(COLORS.muted).font('Helvetica')
          .text(`${item.reorderLevel}`, 645, y + 7, { width: 60, align: 'right' })

        doc.roundedRect(708, y + 4, 65, 14, 3).fill(statusColors[item.status])
        doc.fontSize(7).fillColor('white').font('Helvetica-Bold')
          .text(statusLabels[item.status], 708, y + 8, { width: 65, align: 'center' })

        y += 22

        if (y > 500) {
          doc.addPage()
          y = 50
        }
      })

      generateFooter(doc)
      doc.end()
    } catch (error) {
      reject(error)
    }
  })
}