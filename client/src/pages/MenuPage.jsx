import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { useCustomerRestaurantCart } from '../hooks/useCustomerRestaurantCart.js';
import { useGuestSession } from '../hooks/useGuestSession.js';
import MenuItemAddRow from '../components/MenuItemAddRow.jsx';
import MenuCartPanel from '../components/MenuCartPanel.jsx';
import MenuOrderCheckout from '../components/MenuOrderCheckout.jsx';
import MenuCheckin from '../components/MenuCheckin.jsx';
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
  const { profile, loading: authLoading } = useAuth();
  const isCustomer = profile?.role === 'customer';
  const isOwner = profile?.role === 'owner';
  const restaurantLookup = searchParams.get('id') || routeName;

  const [loading, setLoading] = useState(true);
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [error, setError] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState('');

  // Visitor info gate — collected on check-in screen before menu is shown
  const [checkedIn, setCheckedIn] = useState(false);
  const [localVisitor, setLocalVisitor] = useState(null);

  const restaurantId = restaurant?._id ? String(restaurant._id) : '';
  const profileId = getProfileId(profile);

  // ── Signed-in customer cart (MongoDB, linked to account) ─────────────────
  const {
    cart: memberCart,
    cartError: memberCartError,
    visitorInfo: memberVisitorInfo,
    addLine: memberAddLine,
    removeLine: memberRemoveLine,
    updateQuantity: memberUpdateQty,
    persistTableNumber: memberPersistTable,
    clearRemoteCart: memberClearCart,
    resetLocalCart: memberResetCart
  } = useCustomerRestaurantCart({
    restaurantId,
    profileId,
    isCustomer,
    tableNumber,
    setTableNumber
  });

  // ── Guest session cart (email-verified, no account required) ─────────────
  const guestSession = useGuestSession({
    restaurantId,
    enabled: !isCustomer && Boolean(restaurantId)
  });

  // Pick the active cart source
  const usingGuest = !isCustomer && !isOwner;
  const cart = usingGuest ? guestSession.cart : memberCart;
  const cartError = usingGuest ? guestSession.cartError : memberCartError;
  const addLine = usingGuest ? guestSession.addLine : memberAddLine;
  const removeLine = usingGuest ? guestSession.removeLine : memberRemoveLine;
  const updateQuantity = usingGuest ? guestSession.updateQuantity : memberUpdateQty;

  // Restore check-in state from guest session or member visitor info
  useEffect(() => {
    if (checkedIn) return;
    if (usingGuest && guestSession.isVerified && guestSession.visitorInfo?.visitorName) {
      setLocalVisitor(guestSession.visitorInfo);
      setCheckedIn(true);
    } else if (!usingGuest && memberVisitorInfo?.visitorName) {
      setLocalVisitor(memberVisitorInfo);
      setCheckedIn(true);
    }
  }, [
    checkedIn,
    usingGuest,
    guestSession.isVerified,
    guestSession.visitorInfo,
    memberVisitorInfo
  ]);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  // Defined early so it can be passed to MenuCheckin as prefill
  const activeVisitor = localVisitor || (usingGuest ? guestSession.visitorInfo : memberVisitorInfo);

  const handleCheckin = useCallback(
    (checkinData) => {
      const { sessionToken, ...info } = checkinData;
      setLocalVisitor(info);
      setCheckedIn(true);
      if (usingGuest && sessionToken) {
        guestSession.onVerified({ sessionToken, ...info });
      } else if (!usingGuest && restaurantId) {
        memberAddLine({ menuItemId: null, _skip: true, visitorInfo: info });
      }
    },
    [usingGuest, guestSession, restaurantId, memberAddLine]
  );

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
      if (usingGuest) {
        guestSession.setTableNumber(value);
      } else {
        memberPersistTable(value);
      }
    },
    [usingGuest, guestSession, memberPersistTable]
  );

  const handleOrderSuccess = useCallback(async () => {
    if (usingGuest) {
      await guestSession.clearCart();
    } else {
      await memberClearCart();
      memberResetCart();
    }
    setLocalVisitor(null);
    setCheckedIn(false);
    setOrderSuccess('Order submitted! The restaurant will prepare your items.');
    setTimeout(() => setOrderSuccess(''), 8000);
  }, [usingGuest, guestSession, memberClearCart, memberResetCart]);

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

  if (loading || authLoading) {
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

  // --- CHECK-IN GATE ---
  // Show check-in screen first (skip for owners just browsing their own menu)
  if (!checkedIn && !isOwner) {
    return (
      <MenuCheckin
        restaurant={restaurant}
        profile={profile}
        prefill={activeVisitor}
        onCheckin={handleCheckin}
      />
    );
  }

  const title = restaurant?.name || 'Menu';
  const restaurantState = restaurant?.address?.state || restaurant?.location || '';

  return (
    <div className="menu-reel-root">
      <div className="menu-reel-frame">

        {/* ── TOP BAR ── */}
        <header className="menu-reel-topbar menu-reel-topbar--with-checkout">
          <button type="button" className="menu-reel-topbar-back" onClick={() => navigate(-1)} aria-label="Back">
            ←
          </button>
          <div className="menu-reel-topbar-title">
            <span className="menu-reel-topbar-name">{title}</span>
            {activeVisitor?.visitorName && (
              <span className="menu-reel-topbar-guest">
                {activeVisitor.visitorName}
                {activeVisitor.adultsCount
                  ? ` · ${activeVisitor.adultsCount} adult${activeVisitor.adultsCount > 1 ? 's' : ''}`
                  : ''}
                {activeVisitor.kidsCount ? `, ${activeVisitor.kidsCount} kid${activeVisitor.kidsCount > 1 ? 's' : ''}` : ''}
              </span>
            )}
          </div>
          <button
            type="button"
            className={`menu-topbar-checkout-btn${cartCount > 0 ? ' menu-topbar-checkout-btn--active' : ''}`}
            onClick={() => setCheckoutOpen(true)}
            disabled={cartCount === 0}
          >
            {cartCount > 0 ? `Checkout (${cartCount})` : 'Cart'}
          </button>
        </header>

        {/* ── TABLE + CART STRIP ── */}
        <div className="menu-order-bar">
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
              disabled={cartCount === 0 || !tableNumber.trim()}
              onClick={() => setCheckoutOpen(true)}
            >
              Review order ({cartCount})
            </button>
          </div>
          {cartError && <p className="form-error menu-order-cart-sync-error">{cartError}</p>}
          {orderSuccess && <p className="form-success menu-order-success">{orderSuccess}</p>}
          {cartCount > 0 && (
            <MenuCartPanel
              cart={cart}
              cartCount={cartCount}
              tableNumber={tableNumber}
              restaurantState={restaurantState}
              onRemoveLine={removeLine}
              onQuantityChange={updateQuantity}
              onReview={() => setCheckoutOpen(true)}
              reviewDisabled={cartCount === 0 || !tableNumber.trim()}
            />
          )}
        </div>

        {/* ── MENU REEL ── */}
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
              const itemIdVal = menuItemId(item, idx);
              const ytId = parseYoutubeVideoId(item.youtubeUrl);
              const canAddItem = !Number.isNaN(priceNum);
              const inCart = cart
                .filter((line) => String(line.menuItemId) === String(itemIdVal))
                .reduce((s, line) => s + line.quantity, 0);

              return (
                <article key={itemIdVal} className="menu-reel-slide">
                  <div className="menu-reel-media" aria-hidden={!img && !ytId}>
                    <MenuReelMedia item={item} idx={idx} img={img} />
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
                      itemId={itemIdVal}
                      priceNum={priceNum}
                      canAdd={canAddItem}
                      onAdd={addToCart}
                      disabled={false}
                      inCartQty={inCart}
                    />
                  </div>
                </article>
              );
            })
          )}
        </div>

        <MenuOrderCheckout
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          restaurantId={restaurant?._id}
          tableNumber={tableNumber}
          cart={cart}
          profile={isCustomer ? profile : null}
          visitorInfo={activeVisitor}
          guestSessionToken={usingGuest ? guestSession.sessionToken : null}
          restaurantState={restaurantState}
          onSuccess={handleOrderSuccess}
        />
      </div>
    </div>
  );
}

export default MenuPage;
