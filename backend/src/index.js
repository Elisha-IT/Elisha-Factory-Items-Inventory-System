const express = require('express')
const cors = require('cors')
const morgan = require('morgan')
const { NODE_ENV, PORT, CLIENT_URL } = require('./config/env')
const connectDB = require('./config/db')
const { notFound, errorHandler } = require('./middleware/errorMiddleware')

// ─── Import Routes ──────────────────────────────────────────────────────
const authRoutes = require('./routes/authRoutes')
const userRoutes = require('./routes/userRoutes')
const supplierRoutes = require('./routes/supplierRoutes')
const customerRoutes = require('./routes/customerRoutes')
const materialRoutes = require('./routes/materialRoutes')
const grnRoutes = require('./routes/grnRoutes')  
const returnRoutes = require('./routes/returnRoutes')
const issuingRoutes = require('./routes/issuingRoutes')
const path = require('path')
const inventoryRoutes = require('./routes/inventoryRoutes')
const approvalRoutes = require('./routes/approvalRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const permissionRoutes = require('./routes/permissionRoutes')
const reportRoutes = require('./routes/reportRoutes')


const app = express()
connectDB()

app.use(cors({ origin: CLIENT_URL, credentials: true }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

if (NODE_ENV === 'development') {
  app.use(morgan('dev'))
}

app.get('/', (req, res) => {
  res.json({ success: true, message: 'API running' })
})

const API_PREFIX = '/api/v1'

// ─── API Routes ─────────────────────────────────────────────────────────
app.use(`${API_PREFIX}/auth`, authRoutes)
app.use(`${API_PREFIX}/users`, userRoutes)
app.use(`${API_PREFIX}/suppliers`, supplierRoutes)
app.use(`${API_PREFIX}/customers`, customerRoutes)
app.use(`${API_PREFIX}/materials`, materialRoutes)
app.use(`${API_PREFIX}/grn`, grnRoutes)  
app.use(`${API_PREFIX}/returns`, returnRoutes) 
app.use(`${API_PREFIX}/issuing`, issuingRoutes)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')))
app.use(`${API_PREFIX}/inventory`, inventoryRoutes)
app.use(`${API_PREFIX}/approvals`, approvalRoutes)
app.use(`${API_PREFIX}/dashboard`, dashboardRoutes)
app.use(`${API_PREFIX}/permissions`, permissionRoutes)
app.use(`${API_PREFIX}/reports`, reportRoutes)



app.use(notFound)
app.use(errorHandler)

app.listen(PORT,"0.0.0.0" , () => {
  console.log(`🚀 Server running on port ${PORT}`)
})

process.on('unhandledRejection', (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`)
  process.exit(1)
})