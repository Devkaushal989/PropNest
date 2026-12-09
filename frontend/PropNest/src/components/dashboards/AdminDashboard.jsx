import { useCallback, useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import DashboardHeader from './DashboardHeader.jsx'
import AIAssistant from './AIAssistant.jsx'
import {
  getAdminSummary,
  getAdminUsers,
  getModerationProperties,
  moderateProperty,
  updateAdminUserRole,
} from '../../services/admin.js'

const imageFallback = 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=85'

export default function AdminDashboard({ user, onLogout }) {
  const [view, setView] = useState('overview')
  const [summary, setSummary] = useState({})
  const [properties, setProperties] = useState([])
  const [propertyPagination, setPropertyPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [status, setStatus] = useState('')
  const [listingType, setListingType] = useState('')
  const [propertyType, setPropertyType] = useState('')
  const [propertyPage, setPropertyPage] = useState(1)
  const [userRole, setUserRole] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [userPage, setUserPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [propertyDetails, setPropertyDetails] = useState(null)
  const [userDetails, setUserDetails] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [summaryData, propertyData, userData] = await Promise.all([
        getAdminSummary(user.accessToken),
        getModerationProperties(user.accessToken, { status, listingType, propertyType, page: propertyPage, limit: 20 }),
        getAdminUsers(user.accessToken, {
          role: userRole,
          search: userSearch,
          page: userPage,
          limit: 20,
        }),
      ])
      setSummary(summaryData.summary)
      setProperties(propertyData.properties)
      setPropertyPagination(propertyData.pagination)
      setUsers(userData.users)
      setPagination(userData.pagination)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [listingType, propertyPage, propertyType, status, user.accessToken, userPage, userRole, userSearch])

  useEffect(() => {
    const timer = window.setTimeout(() => { load() }, userSearch ? 250 : 0)
    return () => window.clearTimeout(timer)
  }, [load, userSearch])

  const moderate = async () => {
    try {
      await moderateProperty(user.accessToken, confirm.property._id, confirm.status, reason)
      setConfirm(null)
      setPropertyDetails(null)
      setReason('')
      setNotice(`Property ${confirm.status}.`)
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const changeUserRole = async (account, role) => {
    try {
      await updateAdminUserRole(user.accessToken, account._id, role)
      setNotice(`${account.name}'s role was updated to ${role}.`)
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const chartData = [
    { label: 'Tenants', value: summary.tenants || 0 },
    { label: 'Owners', value: summary.owners || 0 },
    { label: 'Live rent', value: summary.rentListings || 0 },
    { label: 'Live sale', value: summary.saleListings || 0 },
    { label: 'Pending', value: summary.pending || 0 },
  ]

  return <div className="role-dashboard">
    <DashboardHeader user={user} onLogout={onLogout} />
    <main className="role-main">
      <section className="role-intro">
        <p className="eyebrow">ADMIN WORKSPACE</p>
        <h1>Platform control.</h1>
        <p>Manage tenant and owner accounts, review listings, and monitor PropNest activity.</p>
      </section>
      {notice && <p className="owner-notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notice">×</button></p>}
      {error && <p className="owner-error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></p>}
      <nav className="owner-tabs" aria-label="Admin sections">
        <button className={view === 'overview' ? 'active' : ''} onClick={() => setView('overview')}>Overview</button>
        <button className={view === 'properties' ? 'active' : ''} onClick={() => setView('properties')}>Listings</button>
        <button className={view === 'users' ? 'active' : ''} onClick={() => setView('users')}>Tenants &amp; owners</button>
      </nav>

      {view === 'overview' && <>
        <section className="owner-summary admin-summary">
          {[
            ['All users', summary.users],
            ['Tenants', summary.tenants],
            ['Owners', summary.owners],
            ['All properties', summary.properties],
            ['Available for sale', summary.saleListings],
            ['Available for rent', summary.rentListings],
            ['Pending review', summary.pending],
            ['Active listings', summary.active],
            ['Rejected', summary.rejected],
            ['Rental requests', summary.rentalRequests],
          ].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value ?? 0}</strong></article>)}
        </section>
        <section className="role-section analytics-card">
          <div className="role-section-heading"><div><p className="eyebrow">PLATFORM INVENTORY</p><h2>Marketplace health</h2></div></div>
          <div className="analytics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e5df" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#f1f1eb' }} />
                <Bar dataKey="value" fill="#78bdb0" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </>}

      {view === 'properties' && <section className="role-section">
        <div className="role-section-heading">
          <div><p className="eyebrow">LISTING MANAGEMENT</p><h2>Property listings</h2></div>
          <div className="admin-filters">
            <select className="admin-filter" value={propertyType} onChange={(event) => { setPropertyType(event.target.value); setPropertyPage(1) }} aria-label="Filter by property type">
              <option value="">All property types</option><option>Apartment</option><option>House</option><option>Villa</option><option>Plot</option><option>Studio</option><option>Commercial</option>
            </select>
            <select className="admin-filter" value={listingType} onChange={(event) => { setListingType(event.target.value); setPropertyPage(1) }} aria-label="Filter by listing type">
              <option value="">All listing types</option><option value="Rent">For rent</option><option value="Sale">For sale</option>
            </select>
            <select className="admin-filter" value={status} onChange={(event) => { setStatus(event.target.value); setPropertyPage(1) }} aria-label="Filter by status">
              <option value="">All statuses</option><option value="pending">Pending</option><option value="active">Active</option><option value="rejected">Rejected</option><option value="rented">Rented</option><option value="sold">Sold</option>
            </select>
          </div>
        </div>
        {loading ? <div className="role-empty"><h3>Loading listings…</h3></div> : <div className="admin-property-list">
          {properties.length ? properties.map((property) => <article key={property._id}>
            <img src={property.images?.[0]?.url || imageFallback} alt={property.title} />
            <div>
              <p className="eyebrow">{property.propertyType} · {property.listingType === 'Rent' ? 'FOR RENT' : 'FOR SALE'} · {property.status}</p>
              <h3>{property.title}</h3>
              <p>{property.location}</p>
              <strong>₹{Number(property.price).toLocaleString('en-IN')}{property.listingType === 'Rent' ? ' / month' : ''}</strong>
              <span>Owner: {property.owner?.name} ({property.owner?.email})</span>
              <div className="card-actions">
                <button onClick={() => setPropertyDetails(property)}>Inspect</button>
                {property.status !== 'active' && property.status !== 'sold' && property.status !== 'rented' && <button onClick={() => setConfirm({ property, status: 'active' })}>Approve</button>}
                {property.status !== 'rejected' && property.status !== 'sold' && property.status !== 'rented' && <button className="delete" onClick={() => setConfirm({ property, status: 'rejected' })}>Reject</button>}
              </div>
            </div>
          </article>) : <div className="role-empty"><h3>No matching listings</h3><p>Try changing the listing type or status filters.</p></div>}
        </div>}
        {propertyPagination.pages > 1 && <div className="admin-pagination">
          <button type="button" disabled={propertyPage <= 1} onClick={() => setPropertyPage((page) => page - 1)}>Previous</button>
          <span>Page {propertyPagination.page} of {propertyPagination.pages} · {propertyPagination.total} listings</span>
          <button type="button" disabled={propertyPage >= propertyPagination.pages} onClick={() => setPropertyPage((page) => page + 1)}>Next</button>
        </div>}
      </section>}

      {view === 'users' && <section className="role-section">
        <div className="role-section-heading">
          <div><p className="eyebrow">REGISTERED ACCOUNTS</p><h2>Tenants and owners</h2></div>
          <span>{pagination.total || 0} accounts</span>
        </div>
        <div className="admin-user-filters">
          <input type="search" value={userSearch} onChange={(event) => { setUserSearch(event.target.value); setUserPage(1) }} placeholder="Search name or email" aria-label="Search users by name or email" />
          <select className="admin-filter" value={userRole} onChange={(event) => { setUserRole(event.target.value); setUserPage(1) }} aria-label="Filter users by role">
            <option value="">All accounts</option><option value="Tenant">Tenants</option><option value="Property Owner">Property owners</option><option value="Admin">Administrators</option>
          </select>
        </div>
        {loading ? <div className="role-empty"><h3>Loading accounts…</h3></div> : <div className="admin-user-list">
          {users.length ? users.map((account) => <article key={account._id}>
            <div className="admin-account-info">
              <strong>{account.name}</strong>
              <p>{account.email}</p>
              <small>Joined {new Date(account.createdAt).toLocaleDateString()}</small>
            </div>
            <div className="admin-account-actions">
              <span>{account.role}</span>
              <button type="button" className="text-button" onClick={() => setUserDetails(account)}>Details</button>
              {account.role !== 'Admin' && <select className="admin-filter" value={account.role} onChange={(event) => changeUserRole(account, event.target.value)} aria-label={`Change role for ${account.name}`}>
                <option value="Tenant">Tenant</option><option value="Property Owner">Property Owner</option>
              </select>}
            </div>
          </article>) : <div className="role-empty"><h3>No matching accounts</h3><p>Try a different search or role filter.</p></div>}
        </div>}
        {pagination.pages > 1 && <div className="admin-pagination">
          <button type="button" disabled={userPage <= 1} onClick={() => setUserPage((page) => page - 1)}>Previous</button>
          <span>Page {pagination.page} of {pagination.pages}</span>
          <button type="button" disabled={userPage >= pagination.pages} onClick={() => setUserPage((page) => page + 1)}>Next</button>
        </div>}
      </section>}
    </main>

    {propertyDetails && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPropertyDetails(null) }}>
      <section className="property-details-modal" role="dialog" aria-modal="true" aria-labelledby="admin-property-title">
        <button className="modal-close" onClick={() => setPropertyDetails(null)} aria-label="Close details">×</button>
        <div className="details-gallery">{propertyDetails.images?.length ? propertyDetails.images.map((image) => <img key={image.publicId} src={image.url} alt={propertyDetails.title} />) : <img src={imageFallback} alt={propertyDetails.title} />}</div>
        <p className="eyebrow">{propertyDetails.propertyType} · {propertyDetails.listingType === 'Rent' ? 'FOR RENT' : 'FOR SALE'} · {propertyDetails.status}</p>
        <h2 id="admin-property-title">{propertyDetails.title}</h2>
        <strong>₹{Number(propertyDetails.price).toLocaleString('en-IN')}{propertyDetails.listingType === 'Rent' ? ' / month' : ''}</strong>
        <p>{propertyDetails.location} · {propertyDetails.address}</p>
        <p>{propertyDetails.description}</p>
        <p>{propertyDetails.bedrooms} bedrooms · {propertyDetails.bathrooms} bathrooms · {propertyDetails.area} sq ft · {propertyDetails.furnishing}</p>
        <p>Owner: {propertyDetails.owner?.name} ({propertyDetails.owner?.email})</p>
        <div className="details-actions">
          {!['active', 'sold', 'rented'].includes(propertyDetails.status) && <button className="dark-button" onClick={() => setConfirm({ property: propertyDetails, status: 'active' })}>Approve</button>}
          {!['rejected', 'sold', 'rented'].includes(propertyDetails.status) && <button className="danger-button" onClick={() => setConfirm({ property: propertyDetails, status: 'rejected' })}>Reject</button>}
        </div>
      </section>
    </div>}

    {userDetails && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setUserDetails(null) }}>
      <section className="property-details-modal admin-user-details" role="dialog" aria-modal="true" aria-labelledby="admin-user-title">
        <button className="modal-close" onClick={() => setUserDetails(null)} aria-label="Close details">×</button>
        <p className="eyebrow">ACCOUNT DETAILS</p>
        <h2 id="admin-user-title">{userDetails.name}</h2>
        <dl><dt>Email</dt><dd>{userDetails.email}</dd><dt>Account type</dt><dd>{userDetails.role}</dd><dt>Joined</dt><dd>{new Date(userDetails.createdAt).toLocaleString()}</dd><dt>Account ID</dt><dd>{userDetails._id}</dd></dl>
      </section>
    </div>}

    {confirm && <div className="modal-backdrop">
      <div className="delete-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <p className="eyebrow">CONFIRM ACTION</p>
        <h2 id="confirm-title">{confirm.status === 'active' ? 'Approve' : 'Reject'} this property?</h2>
        {confirm.status === 'rejected' && <label>Reason<textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength="500" /></label>}
        <div><button className="text-button" onClick={() => setConfirm(null)}>Cancel</button><button className={confirm.status === 'active' ? 'dark-button' : 'danger-button'} onClick={moderate}>Confirm</button></div>
      </div>
    </div>}
    <AIAssistant user={user} title="Admin Intelligence Assistant" welcome="I can summarize platform statistics and pending moderation activity." quickActions={['How many properties need approval?', 'Summarize registered users', 'Summarize platform activity']} />
  </div>
}
