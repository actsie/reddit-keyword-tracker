# Reddit Keyword Tracker - Quick Start Guide

## What Was Built

A complete, production-ready Reddit keyword search application with:

✅ **Full-featured search interface** with keyword input, subreddit filtering, time ranges, and sorting
✅ **Comprehensive validation** - empty search prevention, subreddit format checking, date range validation
✅ **Advanced pagination** - configurable results per page (10/25/50/100) with page navigation
✅ **URL state management** - all search parameters are saved in the URL for bookmarking/sharing
✅ **Rate limiting** - built-in protection (30 requests/minute)
✅ **Error handling** - clear, user-friendly error messages with retry functionality
✅ **Loading states** - visual feedback during searches
✅ **Responsive design** - works on desktop, tablet, and mobile
✅ **Input sanitization** - XSS and injection attack prevention
✅ **Debounced search** - efficient API usage

## How to Run

### Option 1: Quick Start (Recommended)

```bash
# Navigate to project
cd /Users/stacyenot/Projects/reddit-keyword-tracker

# Install dependencies (first time only)
npm install

# Start development server
npm run dev
```

Then open your browser to: **http://localhost:3000**

### Option 2: Build and Run Production

```bash
# Build for production
npm run build

# Start production server
npm start
```

Then open your browser to: **http://localhost:3000**

## Testing the Application

### 1. Basic Search Test
- Open http://localhost:3000
- Type `artificial intelligence` in the search box
- Click "Search Reddit"
- **Expected**: See a list of Reddit posts with titles, authors, scores, and timestamps

### 2. Subreddit Filter Test
- Enter `technology` in the Subreddits field
- Search again
- **Expected**: Only see results from r/technology

### 3. Time Range Test
- Change "Time Range" to "Past Week"
- Search
- **Expected**: Only see posts from the last 7 days

### 4. Custom Date Range Test
- Select "Custom Range" from Time Range
- Pick start and end dates
- Search
- **Expected**: See posts only within that date range
- **Validation**: If end date is before start date, see error message

### 5. Pagination Test
- Scroll to bottom of results
- Click page "2" or "Next"
- **Expected**: Load next page of results, page scrolls to top

### 6. Sort Test
- Change "Sort By" to "Newest First"
- Search
- **Expected**: Results ordered by date, newest first

### 7. Validation Tests

**Empty Search:**
- Clear the search box
- Try to search
- **Expected**: Red error: "Search query cannot be empty"

**Invalid Subreddit:**
- Enter `invalid subreddit name!@#` in Subreddits
- Try to search
- **Expected**: Red error about invalid subreddit format

**Invalid Date Range:**
- Select Custom Range
- Set end date before start date
- Try to search
- **Expected**: Red error: "Start date must be before or equal to end date"

## Project Structure

```
reddit-keyword-tracker/
├── app/
│   ├── page.tsx                    # Main search page
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Global styles
│   └── api/
│       └── search/
│           └── route.ts            # Search API endpoint
├── components/
│   ├── search-form.tsx             # Search form with all filters
│   ├── search-results.tsx          # Results display + pagination
│   ├── loading-state.tsx           # Loading spinner
│   ├── error-state.tsx             # Error message display
│   ├── no-results-state.tsx        # Empty results message
│   └── ui/                         # Reusable UI components
│       ├── button.tsx
│       ├── input.tsx
│       ├── select.tsx
│       ├── label.tsx
│       ├── card.tsx
│       └── alert.tsx
├── lib/
│   ├── reddit-api.ts               # Reddit API integration
│   ├── validation.ts               # Input validation & sanitization
│   ├── types.ts                    # TypeScript types
│   └── utils.ts                    # Utility functions
├── output_doc/
│   └── PAWGRAMMER_SUMMARY_*.md     # Session documentation
├── .env.local                      # Environment variables (optional)
├── package.json                    # Dependencies
└── README.md                       # Full documentation
```

## Key Features Implemented

### 1. Search Functionality
- ✅ Keyword/phrase search (with quote support for exact matching)
- ✅ Subreddit filtering (single or comma-separated list)
- ✅ Time range presets (hour, day, week, month, year, all)
- ✅ Custom date range picker
- ✅ Sort options (relevance, newest, top)
- ✅ Results per page selector (10/25/50/100)

### 2. Validation & Error Handling
- ✅ Empty query prevention
- ✅ Query length validation (max 512 chars)
- ✅ Subreddit format validation (3-21 alphanumeric + underscore)
- ✅ Max 10 subreddits limit
- ✅ Date range validation (start ≤ end, max 365 days, no future dates)
- ✅ Server-side input sanitization
- ✅ Rate limit handling with clear messages
- ✅ Network error handling with retry option

### 3. Pagination
- ✅ Configurable results per page
- ✅ Page number navigation
- ✅ Previous/Next buttons
- ✅ URL state preservation across pages
- ✅ Auto-scroll to top on page change

### 4. User Experience
- ✅ Real-time validation feedback
- ✅ Loading indicators
- ✅ Error messages with retry buttons
- ✅ Empty state instructions
- ✅ URL-based state (shareable links)
- ✅ Keyboard-friendly navigation
- ✅ Responsive design (mobile/tablet/desktop)

### 5. Performance & Security
- ✅ Rate limiting (30 requests/min per IP)
- ✅ Input sanitization (XSS prevention)
- ✅ Debounced client-side requests
- ✅ Efficient API usage
- ✅ Browser-side caching

## Troubleshooting

**"Port 3000 already in use"**
```bash
# Kill the process using port 3000
lsof -ti:3000 | xargs kill -9
# Or use a different port
npm run dev -- -p 3001
```

**"Module not found" errors**
```bash
# Clean install
rm -rf node_modules .next
npm install
npm run dev
```

**"No results" or API errors**
- Reddit's public API has rate limits
- Wait 60 seconds between rapid searches
- Check internet connection
- Try a simpler search term

## Next Steps

The application is fully functional and ready for use. You can:

1. **Add Reddit API credentials** (optional, for higher rate limits):
   - Create a Reddit app at https://www.reddit.com/prefs/apps
   - Add credentials to `.env.local`

2. **Deploy to production**:
   - Vercel: `vercel deploy`
   - Netlify: Connect to GitHub repo
   - Custom server: Use `npm run build && npm start`

3. **Enhance features**:
   - Add search result export (CSV/JSON)
   - Implement saved searches
   - Add alert notifications
   - Create data visualization/trends

4. **Monitor usage**:
   - Add analytics
   - Track search patterns
   - Monitor API usage

## Support

If you encounter issues:
1. Check the browser console for errors (F12 → Console)
2. Check the terminal output for server errors
3. Refer to the full README.md for detailed documentation
4. Check the output_doc/ folder for session summaries

---

**Status**: ✅ Application is complete and ready for testing
**Last Updated**: October 14, 2025
