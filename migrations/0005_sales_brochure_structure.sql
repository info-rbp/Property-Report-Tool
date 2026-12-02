-- Additive and rollback-compatible: existing page IDs, text, revisions and R2 keys are untouched.
CREATE TABLE IF NOT EXISTS sales_brochure_document (
 id INTEGER PRIMARY KEY CHECK(id=1),
 page_order TEXT NOT NULL,
 theme TEXT NOT NULL DEFAULT 'navy' CHECK(theme IN ('navy','editorial')),
 adaptive INTEGER NOT NULL DEFAULT 1 CHECK(adaptive IN (0,1)),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1),
 updated_at TEXT NOT NULL,
 updated_by TEXT NOT NULL
);
INSERT OR IGNORE INTO sales_brochure_document(id,page_order,theme,adaptive,updated_at,updated_by)
VALUES (1,'[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]','navy',1,'2026-12-02T09:59:00Z','system:brochure-structure-v2');

CREATE TABLE IF NOT EXISTS sales_brochure_extra_pages (
 page_no INTEGER PRIMARY KEY CHECK(page_no=24),
 category TEXT NOT NULL,title TEXT NOT NULL,subtitle TEXT NOT NULL,lead TEXT NOT NULL,
 body TEXT NOT NULL,callout_heading TEXT NOT NULL,callout_text TEXT NOT NULL,
 layout TEXT NOT NULL CHECK(layout='letter'),photo_key TEXT,
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1),
 updated_at TEXT NOT NULL,updated_by TEXT NOT NULL
);
INSERT OR IGNORE INTO sales_brochure_extra_pages(page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by)
VALUES (24,'WELCOME TO PROINSPECT','A welcome from ProInspect','Prepared for [Client or organisation]','Dear [Client name],','Thank you for considering ProInspect Property Services. We provide practical, on-the-ground support for residential properties across Perth, helping landlords, property managers and investors stay informed and coordinate agreed work.

Our team can assist with property inspections and reporting, open homes, leasing support, access and maintenance coordination, and separately scoped Co-Living services. We work alongside you or your appointed property manager, with clear responsibilities and written service arrangements.

This brochure introduces our approach and the services available for discussion. We would welcome the opportunity to understand your property requirements and prepare a tailored scope and quotation.

Please contact us to discuss your next steps.','Kind regards,','[Your name]
ProInspect Property Services
info@proinspect.systems','letter','2026-12-02T09:59:00Z','system:brochure-welcome-template-v1');
