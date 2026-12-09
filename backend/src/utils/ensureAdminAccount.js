const User = require('../models/User')
const { env } = require('../config/env')

async function ensureAdminAccount() {
  if (!env.adminEmail && !env.adminPassword) return
  if (!env.adminEmail || !env.adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must both be configured')
  }
  if (env.adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long')
  }

  let user = await User.findOne({ email: env.adminEmail }).select('+password')
  if (!user) {
    user = await User.create({
      name: 'PropNest Administrator',
      email: env.adminEmail,
      password: env.adminPassword,
      role: 'Admin',
    })
    console.log('Configured administrator account created')
    return
  }

  const passwordMatches = await user.comparePassword(env.adminPassword)
  if (user.role !== 'Admin' || !passwordMatches) {
    user.role = 'Admin'
    user.password = env.adminPassword
    await user.save()
    console.log('Configured administrator account updated')
  }
}

module.exports = { ensureAdminAccount }
