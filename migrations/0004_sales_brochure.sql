CREATE TABLE IF NOT EXISTS sales_brochure_pages (
 page_no INTEGER PRIMARY KEY CHECK(page_no BETWEEN 1 AND 23),
 category TEXT NOT NULL, title TEXT NOT NULL, subtitle TEXT NOT NULL, lead TEXT NOT NULL,
 body TEXT NOT NULL, callout_heading TEXT NOT NULL, callout_text TEXT NOT NULL,
 layout TEXT NOT NULL CHECK(layout IN ('cover','landscape','split','steps','cards','table')),
 photo_key TEXT, revision INTEGER NOT NULL DEFAULT 1 CHECK(revision >= 1),
 updated_at TEXT NOT NULL, updated_by TEXT NOT NULL
);

-- Source: operator-supplied ProInspect_Sales_Brochure.pdf, pages 1–23. Draft content, not commercial activation.
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (1, 'CLIENT SERVICES & SUBSCRIPTION GUIDE', 'Residential & Co-Living Property Services', 'Inspections, rental support and local property attendance for landlords, agencies and investors across Perth.', '', '**Inspections & reporting**
Entry, routine and exit

**Open homes & leasing**
Viewings, applications and handover

**Tenancy & access**
Administration, keys and coordination

**Maintenance support**
Follow-up and approved works', '', 'RESIDENTIAL RENTALS / CO-LIVING / OUTSOURCED SERVICES', 'cover', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (2, 'INTRODUCTION', 'Welcome to ProInspect', 'Local property support when you need someone on site.', 'Whether you manage one rental or a portfolio, there are times when you need someone at the property. We attend, document what we find and give you a clear record to work from.', '**For landlords**
See how your property is being looked after and what may need attention, even when you live outside Perth.

**For property managers**
Get a local team for inspections, viewings and follow-up when your own team is stretched.

**For property investors**
Explore whether furnished co-living suits your property, then discuss what it would take to launch and operate it.', 'Start with one property', 'Tell us where it is and what you need done. We’ll recommend a one-off service or a recurring arrangement.', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (3, 'INTRODUCTION', 'About ProInspect', 'Perth-based property inspections, reporting and field support.', 'You get practical help on the ground and useful information when it’s time to make a decision. We work with private landlords, property managers and investors across metropolitan Perth.', '**See the condition for yourself**
Written observations and photographs help you understand what was visible at the property on the day.

**Keep track of what happens next**
Ask us to record the issue, coordinate approved work and capture the visible result when the job is complete.

**Work with your existing team**
Book one service, add local capacity to your agency or arrange ongoing support for multiple properties.', 'Your decisions stay with you', 'You or your authorised property manager decide what action to take. We can arrange specialist attendance where needed.', 'split', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (4, 'RESIDENTIAL SERVICES', 'Support through the rental cycle', 'Choose the help you need at each stage of the tenancy.', '', '**01  Prepare the property**
Use a pre-leasing condition check, photography or a video walkthrough to prepare for your next listing.

**02  Find and welcome a tenant**
Book viewings and application administration, then arrange the entry condition report and key handover.

**03  Look after the property**
Get routine reports, record maintenance concerns and arrange follow-up visits or approved contractor access.

**04  Renew or hand back the property**
Get support with renewal paperwork, exit evidence, returned keys and approved bond documentation.', '', '', 'steps', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (5, 'RESIDENTIAL SERVICES', 'Inspections & reporting', 'See what’s changed and what needs attention.', '', '**Entry condition report**
A written and photographic record of accessible areas at the start of a tenancy.

**Routine inspection**
A report on observable condition, presentation and matters you may want to follow up.

**Follow-up inspection**
A targeted return visit to document the current state of an earlier issue.

**Exit inspection**
A record of visible condition at handover, with comparison to the entry report when you supply it.

**Other property checks**
Request an inventory, vacancy check, pre-leasing check or maintenance visit.', 'Planning your next inspection?', 'See selected one-off rates on page 19 or compare recurring inspection support on pages 16 and 23.', 'split', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (6, 'RESIDENTIAL SERVICES', 'Open homes & viewings', 'Give prospective tenants a chance to see the property.', 'We attend the property, greet visitors and send you the agreed attendance details and feedback. Your team can use the feedback to follow up after the viewing.', '**Scheduled open home**
A standard viewing at a vacant property, with attendee registration and feedback.

**Private viewing**
A dedicated appointment for one party, arranged when the property and access are ready.

**Video walkthrough**
A recorded look through the property you can share with prospective tenants who can’t attend.

**Marketing support**
Ask about photography, approved social promotion and listing assistance for your campaign.', '', '', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (7, 'RESIDENTIAL SERVICES', 'Leasing support', 'Get practical help from the first enquiry to key handover.', 'Choose the handover or administration tasks you want help with. You or your authorised agent approve the applicant, rent and lease terms.', '**Enquiries and applications**
Have enquiries answered from your approved information, files collated for review and reference checks arranged as agreed.

**Lease paperwork**
Get help preparing approved agreement templates and organising the documents you need for commencement.

**Move-in and handover**
Coordinate the agreed handover, key transfer and entry condition record.

**Rent review and renewal**
Ask for help tracking dates and preparing paperwork for your approved renewal or review.', '', '', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (8, 'RESIDENTIAL SERVICES', 'Tenancy administration', 'Keep tenant requests, forms and property records in order.', 'Choose the administrative work you need help with and receive a record of what was handled and what needs your attention.', '**Tenant requests and correspondence**
Have requests logged, factual updates shared and decisions referred to you or your property manager.

**Approved forms and notices**
Get administrative preparation and organisation of the forms your authorised team directs.

**Date and record tracking**
Keep lease dates, correspondence and approved follow-up together for easy reference.

**Vacate preparation**
Coordinate agreed return arrangements, departure records and handover tasks.', '', '', 'split', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (9, 'RESIDENTIAL SERVICES', 'Bond administration', 'Have the property records and paperwork ready for review.', 'We can help prepare bond documents and organise the condition records you need when a tenancy starts, changes or ends.', '**Lodgement documentation**
Prepare the relevant documents for your review at the start of the tenancy.

**Variation documentation**
Put together the approved paperwork when bond details change.

**Joint disposal paperwork**
Assemble approved forms and supporting records when the tenancy ends.

**Condition evidence**
Bring entry and exit observations, dates and photographs together when you need to review an issue.', 'Who approves the bond outcome?', 'The authorised parties make decisions about claims and disposal.', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (10, 'RESIDENTIAL SERVICES', 'Keys & property access', 'Make it easier for authorised people to get in when they need to.', 'We help owners and property teams coordinate access for inspections, viewings and approved trades, with an agreed record of where keys are kept and who has them.', '**Key collection and return**
Arrange secure collection or handover with the person or location you nominate.

**Key storage and records**
Ask about off-site storage, key audits and an up-to-date property access record.

**Key safes and replacement access**
Arrange a key safe installation or relocation, or coordinate key cutting and locksmith attendance.', 'Booking access support', 'Tell us who currently holds the keys, who needs access and when. We’ll confirm the best arrangement and cost.', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (11, 'RESIDENTIAL SERVICES', 'Maintenance & follow-through', 'Know what was reported, what’s been actioned and what’s still open.', 'Send us a maintenance concern or ask us to follow up on something found during an inspection.', '**Document the issue**
Get photographs and factual observations to help you decide what to do.

**Coordinate approved repairs**
Ask us to obtain quotes, liaise with an approved trade and arrange property access.

**Record completion**
Request a return visit or updated photos to document the visible result.

**Plan your next checks**
Ask about preventative care, specialist attendance or an evidence pack for an incident or insurance matter.', 'Choose your level of support', 'Book one visit, hand the findings to your own team or ask us to coordinate the approved work through to close-out.', 'split', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (12, 'SERVICE PLANS', 'Our subscription offers', 'Choose the support you want in place throughout the year.', 'A subscription gives you a written scope and a predictable arrangement for recurring work.', '**01  Residential Inspection Subscription**
A recurring inspection and viewing plan for owners or property teams who retain day-to-day tenancy decisions.

**02  Outsourced Subscription**
Add capacity across selected work such as inspections, leasing administration, maintenance coordination and reporting.

**03  Co-Living Subscription**
One property-specific engagement from suitability review and launch through to ongoing accommodation operations.', 'Only need help this time?', 'Pay as you go for a single service or a small group of tasks. Selected guide prices are on page 19.', 'cards', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (13, 'CO-LIVING', 'Co-living property support', 'Furnished rooms with shared spaces and agreed services.', 'Co-living can suit people who want furnished accommodation with everyday services arranged for them. For owners, it takes a clear operating plan to keep rooms, residents and shared areas running well.', '**For residents**
A furnished room and shared facilities, with agreed electricity, water, internet and scheduled shared-area cleaning.

**For owners**
One engagement covering the property assessment, preparation, launch, resident support and ongoing reporting.

**For the property**
We review the layout, permitted use, realistic demand, furnishing, utilities and operating costs before proposing a model.', '', '', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (14, 'CO-LIVING', 'Regular rental or co-living?', 'Compare how each model works and what it costs to operate.', '', '|What to compare|Regular rental|Co-living|
|Occupancy|Typically one household under one tenancy.|Residents occupy furnished rooms and share agreed facilities.|
|What rent covers|Inclusions depend on the tenancy agreement.|Weekly rent includes specified utilities, internet and scheduled cleaning.|
|Vacancy|Rental income pauses when the whole property is vacant.|Each unoccupied room reduces collected rent. Other rooms may remain occupied.|
|Owner costs|Budget for property costs, repairs and any agency fees.|Budget for setup, furniture, service fees and any owner-funded works.|
|Day-to-day work|Usual inspection, maintenance and tenancy tasks.|More resident changeovers, shared-area upkeep and service coordination.|
|Suitability|Review demand and readiness for a standard tenancy.|Review layout, permitted use, room demand and operating costs before committing.|', 'Compare net income after costs', 'Estimate rent you expect to collect, then allow for vacancy, fees, owner-paid bills, furnishings and repairs. We can assess both models with you.', 'table', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (15, 'SERVICE PLANS', 'Four ways to work with us', 'Match the service to the work you want covered.', '', '**01  Residential Inspection Subscription**
Choose this if you want regular inspections and standard viewing attendance covered. See page 16.

**02  Outsourced Subscription**
Choose this if your team needs recurring support across selected field and administrative work. See page 17.

**03  Co-Living Subscription**
Choose this if you are considering a furnished shared rental or operating one already. See page 18.

**04  Pay as you go**
Choose this if you need a specific inspection, viewing, handover or other agreed task. See page 19.', '', '', 'cards', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (16, 'SERVICE PLANS / OPTION 1', 'Residential Inspection Subscription', 'Recurring inspections and viewing support for your rental.', 'Suited to private landlords and property teams who organise tenancy decisions and want a dependable local team for field work.', '**Condition reporting**
Entry condition reports, scheduled routine inspections, exit comparisons and inventory reporting within your plan.

**Planned attendance**
Annual inspection planning, up to two routine follow-up inspections annually and standard open homes.

**Key support**
Agreed key storage and key audits help you keep track of access.

**Add what you need**
Private viewings, leasing administration, bond paperwork and maintenance coordination can be quoted separately.', 'Request a subscription quote', 'We’ll confirm the properties, visit allowances and reporting requirements in writing.', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (17, 'SERVICE PLANS / OPTION 2', 'Outsourced Subscription', 'Add local capacity to your property team.', 'Suited to agencies and property businesses that need help across a portfolio or want ongoing support with selected work.', '**On-site support**
Inspections, viewings, contractor access and property evidence when your team needs someone on the ground.

**Day-to-day administration**
Choose help with leasing paperwork, tenancy correspondence, access records and other agreed tasks.

**Maintenance and reporting**
Get support receiving requests, organising quotes, following up approved trades and reporting progress.

**Fit with your team**
Agree the work, volume and reporting arrangements upfront. Your team retains approval and regulated decision-making.', 'Request a portfolio quote', 'Tell us what work you want covered and how often. We’ll price the agreed service scope.', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (18, 'SERVICE PLANS / OPTION 3', 'Co-Living Subscription', 'One engagement from property assessment to day-to-day operations.', 'For suitable shared houses, apartment sites or portfolios, ProInspect can coordinate readiness, launch and ongoing service delivery under one property-specific agreement.', '**Prepare and launch**
Property appraisal, readiness planning, supplier mobilisation, approved marketing and resident placement.

**Support residents**
Tenancy administration, access coordination, service requests and agreed resident communications.

**Keep shared areas running**
Agreed electricity, water and internet, fortnightly professional cleaning in nominated shared areas, and defined everyday maintenance.

**See how the property is performing**
Inspection and inventory records, rent administration, and monthly owner reporting on occupancy, costs and outstanding work.', 'Request a property appraisal', 'We’ll confirm the operating fee, inclusions and any owner-funded setup or major works after assessing the property.', 'split', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (19, 'SERVICE PLANS / OPTION 4', 'Pay-as-you-go fees', 'Book the individual service you need.', 'Selected guide rates in AUD, excluding GST. We confirm the price before you book.', '|INSPECTIONS & REPORTING|AUD EX GST|
|Entry condition report|$200|
|Routine inspection|$60|
|Routine with entry notice|$80|
|Routine follow-up|$60|
|Exit inspection|$100|
|Pre-leasing check|$100|
|Vacant property check|$50|

|VIEWINGS & LEASING|AUD EX GST|
|Standard open home|$50|
|Private viewing|Quote|
|Video walkthrough|Quote|
|Lease preparation|$250|
|Move-in handover|$100|
|Lease renewal support|$250|

|ADMINISTRATION & COORDINATION|AUD EX GST|
|Bond paperwork|$100 per form|
|Standard notice preparation|$100 per notice|
|Maintenance coordination|$50 per work order|
|Key storage, collection & key safes|Quote|', '', 'Travel, specialist work and third-party charges may affect the quote. Ask us about services outside this list.', 'table', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (20, 'GETTING STARTED', 'From enquiry to first visit', 'Know what’s booked, how we’ll get in and what you’ll receive.', '', '**01  Tell us about the property**
Share the suburb, property type, occupancy and the work you need done.

**02  Confirm your service**
We’ll set out what’s included, the price and any documents or decisions you need to provide.

**03  Arrange access**
Share the agreed entry arrangements, key location and relevant details before we attend.

**04  Receive your report or update**
We’ll send your report or service update to the agreed contact and flag items that need a decision.', '', '', 'steps', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (21, 'GETTING STARTED', 'Let’s talk about your property', 'One rental, an agency portfolio or a potential co-living site.', 'Send us the suburb, property type, the support you’re looking for and any date you are working towards. We’ll help you choose a service and confirm availability.', '**Book an inspection or viewing**
Include the inspection type, occupancy and preferred timing.

**Discuss ongoing support**
Tell us how many properties are involved and where your team needs help.

**Ask about co-living**
Share the property layout, number of rooms and whether it’s already furnished or operating.', 'EMAIL PROINSPECT', 'info@proinspect.systems', 'landscape', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (22, 'GETTING STARTED', 'Booking & service terms', 'Know what’s included before your service begins.', 'Your written quote or service agreement sets out the work, price and responsibilities for your property.', '**Scope and timing**
Your booking confirmation lists the agreed work and attendance window. Changes can be confirmed with your ProInspect contact.

**Access and attendance**
Provide agreed entry arrangements and let us know in advance about key, safety or access restrictions.

**Fees and other costs**
Your quote sets out GST, payment timing and any applicable travel, cancellation, non-access or third-party costs.

**Approvals and specialists**
Your authorised team handles property decisions and approvals. Specialist testing and certification are handled by suitably qualified providers.

**Recurring plans**
Your agreement records the included services, any limits and the terms for changes or cancellation.', '', '', 'split', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
INSERT OR IGNORE INTO sales_brochure_pages (page_no,category,title,subtitle,lead,body,callout_heading,callout_text,layout,updated_at,updated_by) VALUES (23, 'SERVICE COMPARISON', 'What’s included?', 'Compare the four ways to work with ProInspect.', '', '|Service|Inspection subscription|Outsourced subscription|Co-living subscription|Pay as you go|
|Entry, routine and exit reports|Included|By agreement|Included|Per booking|
|Inventory and inspection planning|Included|By agreement|Included|Per booking|
|Standard viewings|Included|By agreement|Included|Per booking|
|Key audits and agreed storage|Included|By agreement|Within site scope|By quote|
|Leasing and tenancy admin|Optional|By agreement|Included|Per booking|
|Maintenance coordination|Optional|By agreement|Included|Per booking|
|Agreed utilities and internet|—|—|Included|—|
|Fortnightly shared-area cleaning|—|—|Included|—|
|Monthly co-living owner reporting|—|—|Included|—|
|Setup and major property works|—|By agreement|Owner-funded|By quote|

Included services are subject to the agreed scope and visit allowances. Optional services are quoted separately. Co-living setup and major works are scoped with the owner during appraisal.', 'TALK TO PROINSPECT ABOUT YOUR PROPERTY', 'info@proinspect.systems', 'table', '2026-12-02T07:18:00.000Z', 'system:brochure-reference-import');
