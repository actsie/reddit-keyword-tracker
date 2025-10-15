# Reddit Keyword Tracker

A lightweight web application for tracking keywords across Reddit with advanced search, filtering, and sorting capabilities.

## Features

- **Keyword Search**: Search for keywords or phrases across Reddit
- **Subreddit Filtering**: Filter by specific subreddits or search all of Reddit
- **Time Range Selection**: Choose from preset time ranges (hour, day, week, month, year, all) or set custom date ranges
- **Sort Options**: Sort results by relevance, newest, or top-rated
- **Pagination**: Navigate through results with configurable items per page
- **Real-time Validation**: Client-side validation with helpful error messages
- **Rate Limiting**: Built-in rate limiting to prevent API abuse
- **Responsive Design**: Clean, modern UI that works on desktop and mobile

## Tech Stack

### Frontend
- React 18 + TypeScript
- Vite (build tool)
- TailwindCSS (styling)
- TanStack Query (data fetching & caching)
- React Router (routing)
- Axios (HTTP client)
- date-fns (date formatting)

### Backend
- Node.js + TypeScript
- Express.js (API server)
- Reddit API (OAuth2)
- Node-Cache (in-memory caching)
- Rate limiting middleware
- Input sanitization

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Reddit API credentials (client ID and secret)

### Installation

1. **Clone the repository**
   ```bash
   cd reddit-keyword-tracker
   ```

2. **Install dependencies**

   Frontend:
   ```bash
   cd frontend
   npm install
   ```

   Backend:
   ```bash
   cd backend
   npm install
   ```

3. **Configure Reddit API credentials**

   - Go to https://www.reddit.com/prefs/apps
   - Create a new app (select "script" type)
   - Copy your client ID and secret
   - Update `backend/.env`:

   ```env
   REDDIT_CLIENT_ID=your_client_id_here
   REDDIT_CLIENT_SECRET=your_client_secret_here
   REDDIT_USER_AGENT=reddit-keyword-tracker:v1.0.0 (by /u/yourusername)
   ```

### Running the Application

#### Development Mode

**Start the backend server (from backend directory):**
```bash
npm run dev
```
Server will run on http://localhost:3001

**Start the frontend development server (from frontend directory):**
```bash
npm run dev
```
Frontend will run on http://localhost:5173

#### Production Mode

**Build and start backend:**
```bash
cd backend
npm run build
npm start
```

**Build frontend:**
```bash
cd frontend
npm run build
npm run preview
```

## API Endpoints

### GET /api/search

Search Reddit for posts matching keywords.

**Query Parameters:**
- `q` (required): Keyword or phrase to search
- `subreddits` (optional): Comma-separated list of subreddit names
- `sort` (optional): `relevance`, `new`, or `top` (default: `relevance`)
- `t` (optional): Time range - `hour`, `day`, `week`, `month`, `year`, `all`, or `custom` (default: `week`)
- `start` (optional): Start date for custom range (ISO 8601 format)
- `end` (optional): End date for custom range (ISO 8601 format)
- `page` (optional): Page number (default: 1)
- `per_page` (optional): Results per page, 1-100 (default: 25)

**Example:**
```bash
curl "http://localhost:3001/api/search?q=artificial+intelligence&subreddits=technology,programming&sort=top&t=week&page=1&per_page=25"
```

**Response:**
```json
{
  "posts": [
    {
      "id": "abc123",
      "reddit_id": "abc123",
      "title": "Post title",
      "author": "username",
      "score": 1234,
      "num_comments": 56,
      "subreddit": "technology",
      "url": "https://...",
      "permalink": "/r/technology/comments/...",
      "created_utc": "2025-10-14T10:30:00.000Z",
      "over_18": false,
      "retrieved_at": "2025-10-14T12:00:00.000Z"
    }
  ],
  "total": 150,
  "page": 1,
  "perPage": 25,
  "hasMore": true
}
```

### GET /health

Health check endpoint.

### GET /api/stats

Get cache statistics (for monitoring).

## Architecture

### Frontend Architecture

- **Component Structure**: Modular React components with TypeScript
- **State Management**: React Query for server state, URL state for filters
- **Data Fetching**: Axios with automatic retries and error handling
- **Caching**: 1-minute cache on search results
- **Validation**: Client-side validation with real-time feedback

### Backend Architecture

- **Reddit API Integration**: OAuth2 authentication with automatic token refresh
- **Rate Limiting**:
  - Per-client rate limiting (30 requests per minute)
  - Reddit API rate limiting with automatic retry
  - 2-second minimum interval between Reddit API calls
- **Caching**: 2-minute cache on identical search queries
- **Input Sanitization**: XSS and injection prevention
- **Error Handling**: Structured error responses with retry guidance

### Security Features

- Input sanitization on all requests
- Rate limiting to prevent abuse
- CORS configuration
- No sensitive data in error messages (production)
- Secure Reddit OAuth2 token handling

## Configuration

### Backend Environment Variables

```env
# Reddit API
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_client_secret
REDDIT_USER_AGENT=your_app_name

# Server
PORT=3001
NODE_ENV=development

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=30

# CORS
CORS_ORIGIN=http://localhost:5173
```

### Frontend Environment Variables

```env
VITE_API_URL=http://localhost:3001/api
```

## Development

### Project Structure

```
reddit-keyword-tracker/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── SearchPage.tsx       # Main search page container
│   │   │   ├── SearchForm.tsx       # Search form with filters
│   │   │   └── SearchResults.tsx    # Results display with pagination
│   │   ├── hooks/
│   │   │   └── useSearch.ts         # React Query hook for search
│   │   ├── types/
│   │   │   └── reddit.ts            # TypeScript type definitions
│   │   ├── App.tsx                  # App root with routing
│   │   └── main.tsx                 # Entry point
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── services/
│   │   │   └── reddit.service.ts    # Reddit API integration
│   │   ├── routes/
│   │   │   └── search.routes.ts     # Search API routes
│   │   ├── middleware/
│   │   │   ├── rateLimit.ts         # Rate limiting
│   │   │   └── sanitize.ts          # Input sanitization
│   │   └── server.ts                # Express server setup
│   └── package.json
└── README.md
```

### Adding Features

1. Backend endpoints go in `backend/src/routes/`
2. Frontend components go in `frontend/src/components/`
3. Shared types should be defined in `frontend/src/types/`
4. API integrations go in `backend/src/services/`

## Troubleshooting

### Common Issues

**"Failed to authenticate with Reddit API"**
- Check that your Reddit API credentials are correct
- Ensure your app type is set to "script" in Reddit preferences
- Verify that your User-Agent string is properly formatted

**"Rate limit exceeded"**
- Wait 60 seconds and try again
- Consider reducing search frequency
- Check if multiple clients are using the same IP

**"CORS errors"**
- Ensure backend is running on port 3001
- Check that CORS_ORIGIN in backend .env matches frontend URL
- Clear browser cache and restart both servers

**"No results found"**
- Try different keywords
- Expand time range
- Remove subreddit filters
- Check Reddit API status

## License

MIT License - feel free to use this project for any purpose.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
