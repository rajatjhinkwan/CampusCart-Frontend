# Data Structures & Algorithms Implementation

This project now includes a dedicated Data Structures & Algorithms (DSA) layer to enhance performance, reliability, and code quality. This ensures the application is not only functional but also optimized for scale and speed.

## 1. Trie (Prefix Tree)
**Location:** `my-backend/utils/dsa/Trie.js`
**Usage:** `my-backend/controllers/searchController.js`

### Why?
Standard database searches using "LIKE" or Regex (e.g., `SELECT * FROM products WHERE title LIKE 'app%'`) are slow (O(N)) because they scan every record.

### Implementation
We implemented a **Trie** that loads product, service, room, and job titles into memory when the server starts.
- **Benefit:** Search autocomplete is now **O(L)** (where L is the word length), which is practically instant regardless of how many millions of products you have.
- **Result:** The "Search Suggestions" feature is lightning fast.

## 2. Queue (FIFO)
**Location:** `my-backend/utils/dsa/Queue.js`
**Usage:** `my-backend/services/emailService.js`

### Why?
Sending emails or notifications involves network calls to external providers (Gmail, SendGrid, etc.), which can take 1-3 seconds. If the user has to wait for this, the site feels "slow".

### Implementation
We implemented a **Queue** to handle background tasks.
- **Benefit:** When an email needs to be sent, we `enqueue` it instantly and return a success response to the user. A background worker checks the queue and processes it asynchronously.
- **Result:** User actions (like Sign Up or Forgot Password) feel instant.

## 3. LRU Cache (Doubly Linked List + Hash Map)
**Location:** `my-backend/utils/dsa/LRUCache.js`
**Usage:** `my-backend/utils/dsaManager.js` (Available for Product/Category routes)

### Why?
Fetching the same popular data (like "Featured Products" or "Categories") from the database repeatedly is wasteful and slow.

### Implementation
We implemented a **Least Recently Used (LRU) Cache** using a **Doubly Linked List** and a **Map**.
- **Map:** Provides O(1) access to cached items.
- **Doubly Linked List:** Maintains the order of usage so we can instantly remove the "least recently used" item when the cache is full.
- **Result:** Frequently accessed data is served from memory (microseconds) instead of the database (milliseconds).

## 4. Graph (Adjacency List)
**Location:** `my-backend/utils/dsa/Graph.js`
**Usage:** `my-backend/utils/dsaManager.js` (Initialized for Recommendation/Routing)

### Why?
Many features in modern apps are relational (User A follows User B, Product X is related to Product Y, or Ride routing).

### Implementation
We implemented a **Graph** class with Breadth-First Search (BFS) capabilities.
- **Benefit:** This structure is ready to power a "Recommendation Engine" (e.g., "People who bought X also bought Y") or "Ride Pathfinding".

## 5. Binary Search Tree (BST)
**Location:** `my-backend/utils/dsa/BinarySearchTree.js`

### Why?
Useful for maintaining sorted datasets in memory without constant re-sorting.

### Implementation
A standard BST implementation is included for any future features requiring sorted data streams or range lookups in memory.

---

## How to Verify
The system automatically initializes these structures on server start. You will see logs like:
```
Initializing Search Trie...
Search Trie Initialized successfully.
```
This confirms your application is running with optimized DSA concepts under the hood!
