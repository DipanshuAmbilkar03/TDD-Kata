CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  email TEXT NOT NULL CHECK (char_length(email) <= 254),
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  token_version INTEGER NOT NULL DEFAULT 0,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX users_email_lower_uidx ON users (lower(email));

CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  family_id UUID NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX refresh_tokens_user_idx ON refresh_tokens (user_id);
CREATE INDEX refresh_tokens_family_idx ON refresh_tokens (family_id);
CREATE INDEX refresh_tokens_expiry_idx ON refresh_tokens (expires_at);

CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_code TEXT NOT NULL CHECK (event_code = upper(event_code) AND char_length(event_code) BETWEEN 4 AND 24),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 3 AND 160),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  venue TEXT NOT NULL CHECK (char_length(venue) BETWEEN 2 AND 160),
  category TEXT NOT NULL CHECK (category IN ('concert', 'conference', 'sports', 'theatre', 'comedy', 'workshop', 'festival')),
  start_at TIMESTAMPTZ NOT NULL,
  ticket_price NUMERIC(10, 2) NOT NULL CHECK (ticket_price >= 0),
  seats_total INTEGER NOT NULL CHECK (seats_total > 0 AND seats_total <= 100000),
  seats_available INTEGER NOT NULL CHECK (seats_available >= 0 AND seats_available <= seats_total),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX events_code_upper_uidx ON events (upper(event_code));
CREATE INDEX events_start_at_idx ON events (start_at) WHERE deleted_at IS NULL;
CREATE INDEX events_category_idx ON events (category) WHERE deleted_at IS NULL;

CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  tickets INTEGER NOT NULL CHECK (tickets BETWEEN 1 AND 100000),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  booked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX bookings_user_idx ON bookings (user_id, booked_at DESC);
CREATE INDEX bookings_event_idx ON bookings (event_id);
CREATE INDEX bookings_status_idx ON bookings (status);
