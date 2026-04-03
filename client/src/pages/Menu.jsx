import { useParams } from 'react-router-dom'

function Menu() {
  const { restaurantId } = useParams()

  return (
    <div className="menu">
      <h1>Menu</h1>
      <p>Restaurant ID: {restaurantId}</p>
      {/* Menu items, videos, pictures, ratings, surveys will go here */}
    </div>
  )
}

export default Menu
