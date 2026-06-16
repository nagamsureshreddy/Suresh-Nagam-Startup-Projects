import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { useCustomerRestaurantCart } from '../hooks/useCustomerRestaurantCart.js';
import MenuItemAddRow from '../components/MenuItemAddRow.jsx';
import MenuCartPanel from '../components/MenuCartPanel.jsx';
import MenuOrderCheckout from '../components/MenuOrderCheckout.jsx';
import { menuItemId } from '../utils/menuCart.js';
import { parseYoutubeVideoId, youtubeEmbedSrc } from '../utils/youtubeUrl.js';

function toUrlName(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getProfileId(profile) {
  if (!profile) return '';
  const raw = profile.id ?? profile._id;
  return raw != null ? String(raw) : '';
}

function itemImage(item) {
  if (Array.isArray(item.images) && item.images[0]) return item.images[0];
  if (typeof item.imageUrl === 'string' && item.imageUrl) return item.imageUrl;
  return null;
}

function joinList(value) {
  if (Array.isArray(value) && value.length) {
    return value.map((v) => String(v).trim()).filter(Boolean).join(', ');
  }
  if (typeof value === 'string' && value.trim()) return value.trim();
  return '';
}

function MenuReelMedia({ item, idx, img }) {
  const videoId = useMemo(() => parseYoutubeVideoId(item.youtubeUrl), [item.youtubeUrl]);
  const [playing, setPlaying] = useState(false);

  if (img) {
    return (
      <img
        src={img}
        alt={item.name || 'Dish image'}
        className="menu-reel-img"
        loading={idx < 2 ? 'eager' : 'lazy'}
      />
    );
  }

  if (videoId) {
    const embed = youtubeEmbedSrc(videoId, { autoplay: playing });
    return (
      <div className="menu-reel-youtube">
        {!playing ? (
          <>
            <img
              src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
              alt=""
              className="menu-reel-yt-thumb"
              loading={idx < 2 ? 'eager' : 'lazy'}
            />
            <button type="button" className="menu-reel-yt-play" onClick={() => setPlaying(true)}>
              Play prep video
            </button>
          </>
        ) : (
          <iframe
            title={item.name ? `Prep video: ${item.name}` : 'Preparation video'}
            className="menu-reel-yt-iframe"
            src={embed}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        )}
      </div>
    );
  }

  return <div className="menu-reel-placeholder" />;
}

function MenuPage() {
  const { restaurantId: routeName } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { profile, loading: authLoading, isAuthenticated } = useAuth();
  const isCustomer = isAuthenticated && profile?.role === 'customer';
  const isOwner = isAuthenticated && profile?.role === 'owner';
  const restaurantLookup = searchParams.get('id') || routeName;
  const [loading, setLoading] = useState(true);
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [error, setError] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState('');

  const restaurantId = restaurant?._id ? String(restaurant._id) : '';
  const profileId = getProfileId(profile);

  const {
    cart,
    cartHydrated,
    cartError,
    canUseCart,
    addLine,
    removeLine,
    updateQuantity,
    persistTableNumber,
    clearRemoteCart,
    resetLocalCart
  } = useCustomerRestaurantCart({
    restaurantId,
    profileId,
    isCustomer,
    tableNumber,
    setTableNumber
  });

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  const addToCart = useCallback(
    (line) => {
      addLine(line);
      setOrderSuccess('');
    },
    [addLine]
  );

  const handleTableChange = useCallback(
    (value) => {
      setTableNumber(value);
      persistTableNumber(value);
    },
    [persistTableNumber]
  );

  const handleOrderSuccess = useCallback(async () => {
    await clearRemoteCart();
    resetLocalCart();
    setOrderSuccess('Order submitted! The restaurant will prepare your items.');
    setTimeout(() => setOrderSuccess(''), 8000);
  }, [clearRemoteCart, resetLocalCart]);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError('');
        const menuRes = await axios.get(`/api/menu/restaurant/${encodeURIComponent(restaurantLookup)}`);
        setRestaurant(menuRes.data.restaurant);
        setMenuItems(menuRes.data.items || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load menu.');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [restaurantLookup]);

  if (loading) {
    return (
      <div className="menu-reel-root menu-reel-root--loading">
        <div className="menu-reel-frame menu-reel-frame--static">
          <p className="menu-reel-loading-text">Loading menu…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="menu-reel-root menu-reel-root--loading">
        <div className="menu-reel-frame menu-reel-frame--static menu-reel-error">
          <h2>Something went wrong</h2>
          <p>{error}</p>
          <button type="button" className="menu-reel-back" onClick={() => navigate('/')}>
            Back to home
          </button>
        </div>
      </div>
    );
  }

  const title = restaurant?.name || 'Menu';
  const restaurantState = restaurant?.address?.state || restaurant?.location || '';
  const menuReturnPath =
    restaurant?._id
      ? `/menu/${encodeURIComponent(toUrlName(restaurant.name) || 'restaurant')}?id=${encodeURIComponent(restaurant._id)}`
      : '/';

  const orderSignInState = { from: 'order', returnTo: menuReturnPath };

  return (
    <div className="menu-reel-root">
      <div className="menu-reel-frame">
        <header className="menu-reel-topbar">
          <button type="button" className="menu-reel-topbar-back" onClick={() => navigate(-1)} aria-label="Back">
            ←
          </button>
          <div className="menu-reel-topbar-title">
            <span className="menu-reel-topbar-name">{title}</span>
            {restaurant?.location && <span className="menu-reel-topbar-sub">{restaurant.location}</span>}
          </div>
          <button type="button" className="menu-reel-topbar-home" onClick={() => navigate('/')}>
            Home
          </button>
        </header>

        <div className="menu-order-bar">
          {authLoading ? (
            <p className="muted menu-order-bar-hint">Loading account…</p>
          ) : isCustomer ? (
            <>
              <p className="menu-order-bar-title">Create order</p>
              <p className="menu-order-customer-hint">
                Signed in as <strong>{profile.ownerName || profile.username}</strong> — cart saved to your
                account.
              </p>
              <div className="menu-order-bar-row">
                <label className="menu-order-table-label">
                  <span className="menu-order-table-text">Table #</span>
                  <input
                    type="text"
                    className="menu-order-table-input"
                    placeholder="e.g. 12"
                    value={tableNumber}
                    onChange={(e) => handleTableChange(e.target.value)}
                    autoComplete="off"
                  />
                </label>
                <button
                  type="button"
                  className="menu-order-review-btn"
                  disabled={cart.length === 0 || !tableNumber.trim()}
                  onClick={() => setCheckoutOpen(true)}
                >
                  Review order ({cartCount})
                </button>
              </div>
              {cartError && <p className="form-error menu-order-cart-sync-error">{cartError}</p>}
              {orderSuccess && <p className="form-success menu-order-success">{orderSuccess}</p>}
              {!cartHydrated && canUseCart ? (
                <p className="muted menu-order-bar-hint">Loading your saved cart…</p>
              ) : null}
              <MenuCartPanel
                cart={cart}
                cartCount={cartCount}
                tableNumber={tableNumber}
                restaurantState={restaurantState}
                onRemoveLine={removeLine}
                onQuantityChange={updateQuantity}
                onReview={() => setCheckoutOpen(true)}
                reviewDisabled={cart.length === 0 || !tableNumber.trim()}
              />
            </>
          ) : (
            <div className="menu-order-signin-prompt">
              <p className="menu-order-bar-title">Create order</p>
              {isOwner ? (
                <p className="muted">
                  You are signed in as an <strong>owner</strong>. Sign out and sign in with a{' '}
                  <strong>customer</strong> account to place an order here.
                </p>
              ) : (
                <p className="muted">
                  <Link to="/signin" state={orderSignInState}>Sign in</Link> or{' '}
                  <Link to="/signup" state={orderSignInState}>create a customer account</Link> to browse
                  the menu and place an order at this restaurant.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="menu-reel-viewport">
          {menuItems.length === 0 ? (
            <div className="menu-reel-slide menu-reel-slide--empty">
              <div className="menu-reel-empty-inner">
                <p>No menu items yet.</p>
                <button type="button" className="menu-reel-back" onClick={() => navigate('/')}>
                  Back to home
                </button>
              </div>
            </div>
          ) : (
            menuItems.map((item, idx) => {
              const img = itemImage(item);
              const rawPrice = item.cost ?? item.price;
              const priceNum = Number(rawPrice);
              const calNum = Number(item.calories);
              const ingredientsText = joinList(item.ingredients);
              const allergiesText = joinList(item.allergies);
              const avgRating = Number(item.avgRating);
              const hasRating = item.avgRating != null && item.avgRating !== '' && !Number.isNaN(avgRating);
              const ratingsCount = Number(item.ratingsCount) || 0;
              const itemId = menuItemId(item, idx);
              const key = itemId;
              const ytId = parseYoutubeVideoId(item.youtubeUrl);
              const canAddItem = !Number.isNaN(priceNum);

              return (
                <article key={key} className="menu-reel-slide">
                  <div className="menu-reel-media" aria-hidden={!img && !ytId}>
                    <MenuReelMedia key={key} item={item} idx={idx} img={img} />
                  </div>

                  <div className="menu-reel-caption">
                    <div className="menu-reel-caption-top">
                      <span className="menu-reel-index">
                        {idx + 1} / {menuItems.length}
                      </span>
                    </div>
                    <h2 className="menu-reel-dish-name">{item.name || 'Item'}</h2>

                    <dl className="menu-reel-kv-grid">
                      {!Number.isNaN(priceNum) && (
                        <>
                          <dt className="menu-reel-k">Price</dt>
                          <dd className="menu-reel-v menu-reel-v--price">${priceNum.toFixed(2)}</dd>
                        </>
                      )}
                      {!Number.isNaN(calNum) && (
                        <>
                          <dt className="menu-reel-k">Calories</dt>
                          <dd className="menu-reel-v">{calNum} cal</dd>
                        </>
                      )}
                      <dt className="menu-reel-k">Trending</dt>
                      <dd className="menu-reel-v">{item.isTrending ? 'Yes' : 'No'}</dd>
                      <dt className="menu-reel-k">Spice</dt>
                      <dd className="menu-reel-v menu-reel-v--capitalize">
                        {item.spiceLevel && item.spiceLevel !== 'none' ? item.spiceLevel : 'None'}
                      </dd>
                      <dt className="menu-reel-k">Rating</dt>
                      <dd className="menu-reel-v menu-reel-v--rating">
                        {hasRating
                          ? `${avgRating.toFixed(1)} ★${ratingsCount > 0 ? ` (${ratingsCount})` : ''}`
                          : '—'}
                      </dd>
                      {item.description && (
                        <>
                          <dt className="menu-reel-k menu-reel-k--top">Description</dt>
                          <dd className="menu-reel-v menu-reel-v--multiline">{item.description}</dd>
                        </>
                      )}
                      {ingredientsText && (
                        <>
                          <dt className="menu-reel-k menu-reel-k--top">Ingredients</dt>
                          <dd className="menu-reel-v menu-reel-v--multiline">{ingredientsText}</dd>
                        </>
                      )}
                      {allergiesText && (
                        <>
                          <dt className="menu-reel-k menu-reel-k--top menu-reel-k--allergen">Allergies</dt>
                          <dd className="menu-reel-v menu-reel-v--multiline menu-reel-v--allergen">
                            {allergiesText}
                          </dd>
                        </>
                      )}
                      {item.youtubeUrl && String(item.youtubeUrl).trim() && (
                        <>
                          <dt className="menu-reel-k menu-reel-k--top">Prep video</dt>
                          <dd className="menu-reel-v menu-reel-v--link">
                            <a href={String(item.youtubeUrl).trim()} target="_blank" rel="noopener noreferrer">
                              Open on YouTube
                            </a>
                          </dd>
                        </>
                      )}
                    </dl>

                    <MenuItemAddRow
                      item={item}
                      itemId={itemId}
                      priceNum={priceNum}
                      canAdd={canAddItem && canUseCart}
                      onAdd={addToCart}
                      disabled={!isCustomer || !canUseCart}
                      inCartQty={
                        isCustomer
                          ? cart
                              .filter((line) => String(line.menuItemId) === String(itemId))
                              .reduce((s, line) => s + line.quantity, 0)
                          : 0
                      }
                    />
                  </div>
                </article>
              );
            })
          )}
        </div>

        <MenuOrderCheckout
          open={checkoutOpen && isCustomer}
          onClose={() => setCheckoutOpen(false)}
          restaurantId={restaurant?._id}
          tableNumber={tableNumber}
          cart={cart}
          profile={isCustomer ? profile : null}
          restaurantState={restaurantState}
          onSuccess={handleOrderSuccess}
        />
      </div>
    </div>
  );
}

export default MenuPage;
