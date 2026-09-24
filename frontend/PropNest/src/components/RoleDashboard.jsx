import { useState } from 'react'
import Brand from './Brand.jsx'
import Button from './Button.jsx'

const starterHomes = [
  { id: 'starter-1', title: 'The Hazel House', place: 'Kalyani Nagar, Pune', price: '₹32,000', meta: '2 beds  •  2 baths  •  1,240 sq ft', image: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=85' },
  { id: 'starter-2', title: 'Mango Tree Residence', place: 'Indiranagar, Bengaluru', price: '₹46,500', meta: '3 beds  •  2 baths  •  1,680 sq ft', image: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=85' },
  { id: 'starter-3', title: 'Casa Verde', place: 'Alkapuri, Vadodara', price: '₹24,000', meta: '2 beds  •  1 bath  •  980 sq ft', image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=85' },
]

function getHomes() {
  try {
    const stored = JSON.parse(localStorage.getItem('propnest_properties'))
    return Array.isArray(stored) ? stored : starterHomes
  } catch {
    return starterHomes
  }
}

function HomeCard({ home }) {
  return <article className="role-home-card">
    <img src={home.image} alt={home.title} />
    <div><p className="eyebrow">AVAILABLE HOME</p><h3>{home.title}</h3><p>{home.place}</p><strong>{home.price}<small> / month</small></strong><span>{home.meta}</span></div>
  </article>
}

function OwnerForm({ ownerEmail, onAdded }) {
  const [form, setForm] = useState({ title: '', place: '', price: '', meta: '', image: '' })
  const [error, setError] = useState('')
  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value })
  const submit = (event) => {
    event.preventDefault()
    if (!form.title.trim() || !form.place.trim() || !form.price.trim()) {
      setError('Add a title, location, and monthly rent before publishing.')
      return
    }
    const home = { ...form, id: `home-${Date.now()}`, ownerEmail, image: form.image || starterHomes[0].image, meta: form.meta || 'Details to be added' }
    const homes = [...getHomes(), home]
    localStorage.setItem('propnest_properties', JSON.stringify(homes))
    setForm({ title: '', place: '', price: '', meta: '', image: '' })
    setError('')
    onAdded(homes)
  }

  return <form className="owner-form" onSubmit={submit}>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="owner-form-grid"><label>Home title<input value={form.title} onChange={change('title')} placeholder="e.g. Palm Grove Apartment" /></label><label>Location<input value={form.place} onChange={change('place')} placeholder="City and neighbourhood" /></label><label>Monthly rent<input value={form.price} onChange={change('price')} placeholder="e.g. ₹35,000" /></label><label>Home details<input value={form.meta} onChange={change('meta')} placeholder="e.g. 2 beds • 2 baths" /></label><label className="owner-image-field">Image URL<input value={form.image} onChange={change('image')} placeholder="Optional image URL" /></label></div>
    <Button type="submit">Publish home <span>↗</span></Button>
  </form>
}

export default function RoleDashboard({ user, role, onLogout }) {
  const isOwner = role === 'Property Owner'
  const [homes, setHomes] = useState(getHomes)
  const ownerHomes = homes.filter((home) => home.ownerEmail === user?.email)
  const firstName = user?.name?.split(' ')[0] || 'there'

  return <div className="role-dashboard">
    <header className="role-header"><Brand /><div className="role-user"><span>{user?.name}</span><button onClick={onLogout}>Sign out ↗</button></div></header>
    <main className="role-main">
      <section className="role-intro"><p className="eyebrow">{isOwner ? 'PROPERTY OWNER WORKSPACE' : 'TENANT WORKSPACE'}</p><h1>{isOwner ? `Welcome, ${firstName}.` : `Find a place, ${firstName}.`}</h1><p>{isOwner ? 'Add your homes and keep your listings in one simple place.' : 'Explore homes that could become your next address.'}</p></section>
      {isOwner ? <>
        <section className="role-section"><div className="role-section-heading"><div><p className="eyebrow">YOUR LISTINGS</p><h2>{ownerHomes.length ? 'Homes you have published' : 'Your listings are empty'}</h2></div><span>{ownerHomes.length} {ownerHomes.length === 1 ? 'home' : 'homes'}</span></div>{ownerHomes.length ? <div className="role-home-grid">{ownerHomes.map((home) => <HomeCard key={home.id} home={home} />)}</div> : <div className="role-empty"><span>＋</span><h3>Add your first home</h3><p>Publish a listing below and it will appear here.</p></div>}</section>
        <section className="role-section add-home-section"><div className="role-section-heading"><div><p className="eyebrow">CREATE A LISTING</p><h2>Share a home</h2></div></div><OwnerForm ownerEmail={user?.email} onAdded={setHomes} /></section>
      </> : <section className="role-section"><div className="role-section-heading"><div><p className="eyebrow">AVAILABLE HOMES</p><h2>Places worth seeing</h2></div><span>{homes.length} homes</span></div><div className="role-home-grid">{homes.map((home) => <HomeCard key={home.id} home={home} />)}</div></section>}
    </main>
  </div>
}