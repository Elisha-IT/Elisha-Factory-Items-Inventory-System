const mongoose = require('mongoose')
const { MONGO_URI } = require('./env')

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(MONGO_URI, {
      
      dbName: 'Inventory' 
    })
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`)
    console.log(`📦 Database: ${conn.connection.name}`)
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`)
    process.exit(1)
  }
}

module.exports = connectDB