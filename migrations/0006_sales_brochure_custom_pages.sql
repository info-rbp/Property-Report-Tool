-- Additive storage for user-created brochure pages. IDs are immutable.
-- Removing a page changes only sales_brochure_document.page_order; no text or photos are destroyed.
CREATE TABLE IF NOT EXISTS sales_brochure_custom_pages (
 page_no INTEGER PRIMARY KEY CHECK(page_no BETWEEN 25 AND 274),
 category TEXT NOT NULL,title TEXT NOT NULL,subtitle TEXT NOT NULL,lead TEXT NOT NULL,
 body TEXT NOT NULL,callout_heading TEXT NOT NULL,callout_text TEXT NOT NULL,
 layout TEXT NOT NULL CHECK(layout IN ('landscape','split','steps','cards','table','letter')),
 photo_key TEXT,
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1),
 updated_at TEXT NOT NULL,updated_by TEXT NOT NULL
);
