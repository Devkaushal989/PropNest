const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })

const mongoose = require('mongoose')
const Property = require('../src/models/Property')
const User = require('../src/models/User')

const propertyTypes = ['Apartment', 'House', 'Villa', 'Plot', 'Studio', 'Commercial']
const imageFilesByType = {
  Apartment: ['apartment-1.jpg', 'apartment-2.jpg'],
  House: ['house-1.jpg', 'house-2.jpg'],
  Villa: ['villa-1.jpg', 'villa-2.jpg'],
  Plot: ['plot-1.jpg'],
  Studio: ['studio-1.jpg', 'studio-2.jpg'],
  Commercial: ['commercial-1.jpg'],
}
const cities = [
  { name: 'New Delhi', state: 'Delhi', locality: 'Dwarka' },
  { name: 'Gurugram', state: 'Haryana', locality: 'Sector 56' },
  { name: 'Mumbai', state: 'Maharashtra', locality: 'Andheri West' },
  { name: 'Bengaluru', state: 'Karnataka', locality: 'Whitefield' },
  { name: 'Hyderabad', state: 'Telangana', locality: 'Gachibowli' },
  { name: 'Pune', state: 'Maharashtra', locality: 'Hinjawadi' },
  { name: 'Chennai', state: 'Tamil Nadu', locality: 'Adyar' },
  { name: 'Jaipur', state: 'Rajasthan', locality: 'Vaishali Nagar' },
  { name: 'Ahmedabad', state: 'Gujarat', locality: 'Prahlad Nagar' },
  { name: 'Kolkata', state: 'West Bengal', locality: 'Salt Lake' },
]
const titleWords = ['Maple', 'Palm', 'Amber', 'Willow', 'Cedar', 'Lotus', 'Sapphire', 'Orchid', 'Meadow', 'Cypress']
const amenitiesByType = {
  Apartment: ['Parking', 'Security', 'Lift'],
  House: ['Parking', 'Garden', 'Security'],
  Villa: ['Parking', 'Garden', 'Pool', 'Security'],
  Plot: ['Road Access', 'Water Supply', 'Electricity'],
  Studio: ['Furnished', 'Security', 'Public Transport'],
  Commercial: ['Parking', 'Power Backup', 'Road Access'],
}

function createDemoProperties(ownerId) {
  return Array.from({ length: 100 }, (_, index) => {
    const propertyType = propertyTypes[index % propertyTypes.length]
    const imageFile = imageFilesByType[propertyType][Math.floor(index / propertyTypes.length) % imageFilesByType[propertyType].length]
    const city = cities[index % cities.length]
    const listingType = propertyType === 'Plot'
      ? 'Sale'
      : propertyType === 'Studio'
        ? 'Rent'
        : index % 4 === 0 ? 'Sale' : 'Rent'
    const isSale = listingType === 'Sale'
    const isPlot = propertyType === 'Plot'
    const isCommercial = propertyType === 'Commercial'
    const bedrooms = isPlot || isCommercial ? 0 : propertyType === 'Studio' ? 1 : 2 + (index % 4)
    const bathrooms = isPlot ? 0 : isCommercial ? 1 + (index % 3) : propertyType === 'Studio' ? 1 : 1 + (index % 3)
    const baseRent = { Apartment: 18000, House: 32000, Villa: 65000, Plot: 0, Studio: 14000, Commercial: 40000 }[propertyType]
    const baseSale = { Apartment: 4500000, House: 8500000, Villa: 18000000, Plot: 3500000, Studio: 2800000, Commercial: 9000000 }[propertyType]

    return {
      owner: ownerId,
      title: `${titleWords[index % titleWords.length]} ${propertyType} ${city.name} ${String(index + 1).padStart(3, '0')}`,
      description: `Sample ${propertyType.toLowerCase()} listing in ${city.name}, created for PropNest demonstration and admin review.`,
      propertyType,
      listingType,
      price: isSale ? baseSale + (index % 7) * 750000 : baseRent + (index % 7) * 2500,
      location: city.name,
      address: `${city.locality}, ${city.name}, ${city.state}`,
      bedrooms,
      bathrooms,
      area: isPlot ? 1800 + (index % 8) * 350 : isCommercial ? 900 + (index % 8) * 250 : 550 + (index % 8) * 180,
      amenities: amenitiesByType[propertyType],
      status: 'active',
      furnishing: propertyType === 'Studio' || index % 3 === 0 ? 'Furnished' : index % 2 === 0 ? 'Semi-Furnished' : 'Unfurnished',
      images: [{
        url: `/demo-properties/${imageFile}`,
        publicId: `local-demo:${propertyType.toLowerCase()}`,
        originalName: imageFile,
        format: 'jpg',
      }],
    }
  })
}

async function seedDemoProperties() {
  const demoProperties = createDemoProperties(null)
  if (process.argv.includes('--dry-run')) {
    const counts = propertyTypes.map((type) => `${type}: ${demoProperties.filter((item) => item.propertyType === type).length}`)
    console.log(`Prepared ${demoProperties.length} active demo listings (${counts.join(', ')}).`)
    return
  }

  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required in backend/.env')
  await mongoose.connect(process.env.MONGO_URI)
  try {
    const owner = await User.findOne({ role: 'Property Owner' }).sort({ createdAt: 1 }).select('_id')
    if (!owner) throw new Error('Create a Property Owner account before seeding demo listings.')

    const records = createDemoProperties(owner._id)
    const titles = records.map((property) => property.title)
    const legacyTitles = titles.map((title) => `Demo ${title}`)
    const existingProperties = await Property.find({
      owner: owner._id,
      title: { $in: [...titles, ...legacyTitles] },
    }).select('_id title images').lean()
    const existingByTitle = new Map(existingProperties.map((property) => [property.title, property]))
    const updates = records.flatMap((property) => {
      const existing = existingByTitle.get(property.title) || existingByTitle.get(`Demo ${property.title}`)
      if (!existing) return []
      const update = {}
      if (existing.title !== property.title) update.title = property.title
      if (existing.images?.[0]?.url !== property.images[0].url) update.images = property.images
      if (!Object.keys(update).length) return []
      return [{
        updateOne: {
          filter: { _id: existing._id },
          update: { $set: update },
        },
      }]
    })
    if (updates.length) await Property.bulkWrite(updates)

    const newRecords = records.filter((property) => (
      !existingByTitle.has(property.title) && !existingByTitle.has(`Demo ${property.title}`)
    ))
    if (newRecords.length) await Property.insertMany(newRecords)

    console.log(`Updated ${updates.length} existing listings; added ${newRecords.length}; skipped ${records.length - updates.length - newRecords.length} unchanged listings.`)
  } finally {
    await mongoose.disconnect()
  }
}

seedDemoProperties().catch((error) => {
  console.error('Unable to seed demo properties:', error.message)
  process.exitCode = 1
})
