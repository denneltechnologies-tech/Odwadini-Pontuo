import os
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def create_document():
    doc = Document()

    # Set page margins to 1 inch
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)
        
        # Add Header & Footer
        header = section.header
        hp = header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("GHANA LOCAL MARKETS — STRATEGIC PROJECT PLAN & TECHNICAL ROADMAP")
        hrun.font.name = "Arial"
        hrun.font.size = Pt(8.5)
        hrun.font.color.rgb = RGBColor(120, 120, 120)

        footer = section.footer
        fp = footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        frun1 = fp.add_run("Confidential — For Internal & Strategic Implementation Only\t\tPowered by 360 Group Ltd & Odwadini Mpuntuo")
        frun1.font.name = "Arial"
        frun1.font.size = Pt(8.5)
        frun1.font.color.rgb = RGBColor(140, 140, 140)

    # Color Palette definitions
    PRIMARY_COLOR = RGBColor(26, 92, 53)      # Forest Green #1A5C35
    SECONDARY_COLOR = RGBColor(184, 134, 11)  # Warm Gold #B8860B
    DARK_TEXT = RGBColor(34, 34, 34)          # Charcoal #222222
    MUTED_TEXT = RGBColor(100, 100, 100)      # Muted Gray #646464
    HEX_PRIMARY = "1A5C35"
    HEX_SECONDARY = "B8860B"
    HEX_LIGHT_BG = "F4F7F4"
    HEX_GOLD_BG = "FBF7EE"
    HEX_BORDER = "D1D5DB"

    def style_heading1(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(20)
        p.paragraph_format.space_after = Pt(8)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.font.name = "Arial"
        run.font.size = Pt(17)
        run.font.bold = True
        run.font.color.rgb = PRIMARY_COLOR
        return p

    def style_heading2(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(14)
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.font.name = "Arial"
        run.font.size = Pt(13)
        run.font.bold = True
        run.font.color.rgb = SECONDARY_COLOR
        return p

    def style_heading3(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.font.name = "Arial"
        run.font.size = Pt(11)
        run.font.bold = True
        run.font.color.rgb = DARK_TEXT
        return p

    def add_p(text, bold_prefix="", space_after=6, italic=False):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(space_after)
        p.paragraph_format.line_spacing = 1.15
        if bold_prefix:
            r_pre = p.add_run(bold_prefix + " ")
            r_pre.font.name = "Arial"
            r_pre.font.size = Pt(10.5)
            r_pre.font.bold = True
            r_pre.font.color.rgb = DARK_TEXT
        run = p.add_run(text)
        run.font.name = "Arial"
        run.font.size = Pt(10.5)
        run.font.color.rgb = DARK_TEXT
        run.font.italic = italic
        return p

    def add_bullet(text, bold_prefix=""):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.15
        if bold_prefix:
            r_pre = p.add_run(bold_prefix + " ")
            r_pre.font.name = "Arial"
            r_pre.font.size = Pt(10.5)
            r_pre.font.bold = True
            r_pre.font.color.rgb = DARK_TEXT
        run = p.add_run(text)
        run.font.name = "Arial"
        run.font.size = Pt(10.5)
        run.font.color.rgb = DARK_TEXT
        return p

    def add_callout(title, body_text, hex_bg=HEX_LIGHT_BG, hex_border=HEX_PRIMARY):
        tbl = doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = tbl.cell(0, 0)
        cell.width = Inches(6.5)
        
        # Shading
        shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_bg}"/>')
        cell._tc.get_or_add_tcPr().append(shading)
        
        # Left thick border, others none
        borders = parse_xml(f'''
            <w:tcBorders {nsdecls("w")}>
                <w:top w:val="none"/>
                <w:left w:val="single" w:sz="36" w:space="0" w:color="{hex_border}"/>
                <w:bottom w:val="none"/>
                <w:right w:val="none"/>
            </w:tcBorders>
        ''')
        cell._tc.get_or_add_tcPr().append(borders)
        
        # Padding
        mar = parse_xml(f'''
            <w:tcMar {nsdecls("w")}>
                <w:top w:w="160" w:type="dxa"/>
                <w:bottom w:w="160" w:type="dxa"/>
                <w:left w:w="220" w:type="dxa"/>
                <w:right w:w="200" w:type="dxa"/>
            </w:tcMar>
        ''')
        cell._tc.get_or_add_tcPr().append(mar)

        cp = cell.paragraphs[0]
        cp.paragraph_format.space_after = Pt(4)
        trun = cp.add_run(title)
        trun.font.name = "Arial"
        trun.font.size = Pt(11)
        trun.font.bold = True
        trun.font.color.rgb = PRIMARY_COLOR if hex_border == HEX_PRIMARY else SECONDARY_COLOR

        bp = cell.add_paragraph()
        bp.paragraph_format.space_after = Pt(2)
        brun = bp.add_run(body_text)
        brun.font.name = "Arial"
        brun.font.size = Pt(10)
        brun.font.color.rgb = DARK_TEXT
        
        # Add space after table
        empty_p = doc.add_paragraph()
        empty_p.paragraph_format.space_after = Pt(6)

    def style_table(table, header_bg=HEX_PRIMARY, col_widths=None):
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        # Format Header Row
        header_row = table.rows[0]
        header_tr = header_row._tr.get_or_add_trPr()
        header_tr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))

        for i, cell in enumerate(header_row.cells):
            shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{header_bg}"/>')
            cell._tc.get_or_add_tcPr().append(shading)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(6)
            for r in p.runs:
                r.font.name = "Arial"
                r.font.size = Pt(10)
                r.font.bold = True
                r.font.color.rgb = RGBColor(255, 255, 255)

        # Format Data Rows
        for r_idx, row in enumerate(table.rows[1:]):
            row_bg = "FFFFFF" if r_idx % 2 == 0 else "F9FAFB"
            for cell in row.cells:
                shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{row_bg}"/>')
                cell._tc.get_or_add_tcPr().append(shading)
                cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
                p = cell.paragraphs[0]
                p.paragraph_format.space_before = Pt(5)
                p.paragraph_format.space_after = Pt(5)
                for r in p.runs:
                    r.font.name = "Arial"
                    r.font.size = Pt(9.5)
                    r.font.color.rgb = DARK_TEXT

        # Apply subtle borders
        for row in table.rows:
            for cell in row.cells:
                borders = parse_xml(f'''
                    <w:tcBorders {nsdecls("w")}>
                        <w:top w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER}"/>
                        <w:left w:val="none"/>
                        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER}"/>
                        <w:right w:val="none"/>
                    </w:tcBorders>
                ''')
                cell._tc.get_or_add_tcPr().append(borders)

        if col_widths:
            for row in table.rows:
                for idx, width in enumerate(col_widths):
                    row.cells[idx].width = Inches(width)

    # ==================== COVER / TITLE SECTION ====================
    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(36)
    title_p.paragraph_format.space_after = Pt(4)
    run_badge = title_p.add_run("360 GROUP LTD • MASTER STRATEGY & PRODUCT ROADMAP")
    run_badge.font.name = "Arial"
    run_badge.font.size = Pt(11)
    run_badge.font.bold = True
    run_badge.font.color.rgb = SECONDARY_COLOR

    h_main = doc.add_paragraph()
    h_main.paragraph_format.space_after = Pt(8)
    run_main = h_main.add_run("GHANA LOCAL MARKETS (GLM)\n& ODWADINI HYPERLOCAL MARKETPLACE")
    run_main.font.name = "Arial"
    run_main.font.size = Pt(24)
    run_main.font.bold = True
    run_main.font.color.rgb = PRIMARY_COLOR

    sub_p = doc.add_paragraph()
    sub_p.paragraph_format.space_after = Pt(24)
    run_sub = sub_p.add_run("Comprehensive Project Plan: Transforming Ghana's Informal Market Economy through Assisted E-Commerce, Concierge Fulfillment, and Ground-Agent Networks")
    run_sub.font.name = "Arial"
    run_sub.font.size = Pt(13)
    run_sub.font.italic = True
    run_sub.font.color.rgb = MUTED_TEXT

    # Meta Table
    meta_tbl = doc.add_table(rows=4, cols=2)
    meta_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    meta_data = [
        ("Project Name:", "Ghana Local Markets (ghanalocalmarkets.com) & Odwadini Mpuntuo"),
        ("Initiative Lead:", "360 Group Ltd (Accra, Ghana)"),
        ("Document Version & Date:", "Version 2.0 (Master Blueprint) • October 2026"),
        ("Strategic Horizon:", "Phase 1 to Phase 4 (2026 – 2027)")
    ]
    for idx, (label, val) in enumerate(meta_data):
        row = meta_tbl.rows[idx]
        p0 = row.cells[0].paragraphs[0]
        r0 = p0.add_run(label)
        r0.font.name = "Arial"
        r0.font.size = Pt(10)
        r0.font.bold = True
        r0.font.color.rgb = PRIMARY_COLOR

        p1 = row.cells[1].paragraphs[0]
        r1 = p1.add_run(val)
        r1.font.name = "Arial"
        r1.font.size = Pt(10)
        r1.font.color.rgb = DARK_TEXT

    style_table(meta_tbl, header_bg="FFFFFF", col_widths=[2.2, 4.3])

    doc.add_page_break()

    # ==================== TABLE OF CONTENTS / EXECUTIVE SUMMARY ====================
    style_heading1("Executive Summary & Core Thesis")
    
    add_p(
        "Ghana's local commercial markets—led by Makola, Kejetia, Kaneshie, Techiman, and Takoradi Market Circle—represent "
        "the undeniable lifeblood of the nation's retail economy. Millions of cedis trade hands daily across food commodities, textiles, "
        "traditional medicines, spices, and artisanal crafts. However, over 85% of these traders are digitally excluded due to literacy barriers, "
        "time constraints, lack of digital payment tools, and logistical complexities.",
        bold_prefix="The Opportunity:"
    )
    add_p(
        "Standard e-commerce platforms (e.g., Jumia, Tonaton, traditional multi-vendor apps) fail in this demographic because they expect "
        "market women to independently photograph products, write descriptions, manage online stock, and negotiate delivery logistics. "
        "Ghana Local Markets solves this gap through an **Assisted Hyperlocal E-Commerce Model** ('Agent-Led Digitization') paired with a "
        "**Managed Concierge Middle Layer**.",
        bold_prefix="The Breakthrough Model:"
    )

    add_callout(
        "Strategic Pillar: Assisted Commerce + Branded Concierge",
        "1. Field Agents go into Makola, Kejetia, etc., to onboard market women, photograph goods, register stalls, and manage listings.\n"
        "2. When a buyer orders online or via the app, the request flows directly to the GLM Operations Middle Layer.\n"
        "3. GLM verifies availability, dispatches an agent/runner to collect and inspect the product from the stall.\n"
        "4. The order is packaged in official branded Ghana Local Markets packaging and delivered via GLM dispatch riders.\n"
        "5. The seller gets paid instantly on Mobile Money, while the buyer receives guaranteed authentic market goods with doorstep convenience."
    )

    # Document Structure Overview Table
    style_heading2("Document Architecture & Roadmap Matrix")
    matrix_tbl = doc.add_table(rows=11, cols=3)
    headers = ["Section", "Core Focus Area", "Key Deliverables / Impact"]
    for i, h in enumerate(headers):
        matrix_tbl.rows[0].cells[i].paragraphs[0].text = h
    
    sections_list = [
        ("Section 1", "Foundational Audit: What We Have Built", "Full SPA, 400+ vendor directory, Node.js server, Admin portal, Dokploy VPS"),
        ("Section 2", "The New Marketplace Paradigm & Vision", "Transition from read-only directory to transactional multi-vendor engine"),
        ("Section 3", "Assisted Commerce & Ground-Agent System", "Agent recruitment, stall onboarding, field tablets, commission structure"),
        ("Section 4", "The Managed Middle Layer & Concierge Fulfillment", "Order desk, verification runners, branded packaging, last-mile dispatch"),
        ("Section 5", "Financial Architecture & Payment Processing", "MoMo splits (MTN/Telecel), escrow release, commission take-rates, trader payouts"),
        ("Section 6", "Mobile Application Strategy (Buyer & Agent)", "Flutter cross-platform apps: Customer Storefront & Offline Field Agent Tool"),
        ("Section 7", "Technical Architecture & System Migration", "PostgreSQL/Supabase transition, Node/Express/Fastify API, Redis caching, USSD fallback"),
        ("Section 8", "Legal, Quality Control & Trust Framework", "Weight/freshness checks, return policies, Market Queen dispute resolutions"),
        ("Section 9", "Phased Execution Roadmap & Milestones", "Sprint-by-sprint rollout: Pilot Makola -> Accra Cluster -> Ashanti -> National"),
        ("Section 10", "Risk Management & Mitigation Strategy", "Cash-on-delivery mitigation, inventory stockout handling, agent fraud prevention")
    ]
    for row_idx, (s_num, s_title, s_deliv) in enumerate(sections_list, start=1):
        matrix_tbl.rows[row_idx].cells[0].paragraphs[0].text = s_num
        matrix_tbl.rows[row_idx].cells[1].paragraphs[0].text = s_title
        matrix_tbl.rows[row_idx].cells[2].paragraphs[0].text = s_deliv

    style_table(matrix_tbl, header_bg=HEX_PRIMARY, col_widths=[1.2, 2.5, 2.8])

    doc.add_page_break()

    # ==================== SECTION 1 ====================
    style_heading1("1. Foundational Audit: What Has Been Built So Far")
    add_p(
        "Before expanding into assisted transactions and mobile apps, it is critical to document the substantial, high-grade digital foundation "
        "already built and running in the current repository. The existing codebase provides an ultra-fast, lightweight base that has already eliminated "
        "expensive third-party dependencies."
    )

    style_heading2("1.1 Frontend Web Ecosystem")
    add_bullet("Responsive Single Page Application with 9 dedicated views: Home (#home), Find Products (#products), Markets Directory (#markets), How It Works (#how-it-works), Market Leaders (#leaders), Support Orgs (#support), Stories (#stories), Upcoming Exhibitions (#exhibitions), and About (#about).", "Master Marketplace Web Portal (index.html):")
    add_bullet("Dedicated high-conversion landing page designed for Meta, TikTok, and Google ad campaigns, complete with live countdown clock to Workers' Day (1st May 2026), agenda details, and lead-capture form.", "Campaign & Ad Landing Page (landing.html):")
    add_bullet("Extensive design system leveraging Ghanaian heritage colors (Forest Green #29b054, Royal Gold #dfbe75), Playfair Display editorial typography, Plus Jakarta Sans, and native local-storage Dark/Light theme switching.", "Unified Theme & Styling Engine (styles.css):")

    style_heading2("1.2 Seeded Hyperlocal Directory & Data Assets")
    add_bullet("Over 26,000 lines of structured JSON cataloging 400+ real vendors (50 vendors each across Makola, Kejetia, Kaneshie, Takoradi, Tamale, Agbogbloshie, Techiman, and Kotokuraba). Contains stall numbers, product categories, prices in GH₵, working hours, and pre-formatted WhatsApp URLs.", "400+ Verified Vendor Engine (assets/data/market_vendors.json):")
    add_bullet("Categorized historical event photography (2025/2026 health screenings, aerobics, celebrations) with full-screen lightbox viewer.", "Interactive Event Gallery (assets/data/gallery.json):")

    style_heading2("1.3 Server & Administrative Operations")
    add_bullet("Zero external npm dependencies. Built strictly on native Node.js (http, fs, path, crypto) for extreme speed, low RAM footprint, and instant cold starts.", "Native REST Server (server.js):")
    add_bullet("Automated subdomains: admin.ghanalocalmarkets.com (Operations dashboard), landing.ghanalocalmarkets.com (Campaign page), with 301 redirects for join./app./portal. subdomains.", "Smart Subdomain Routing:")
    add_bullet("Secured with master key authentication, rate-limiting (5 failed attempts locks IP), 1-click WhatsApp outreach with automatic Ghanaian phone number normalization (024... -> 23324...), digital printable event pass generation, and CSV export.", "Operations Admin Dashboard (admin.html & admin.js):")

    style_heading2("1.4 Infrastructure & Cloud VPS")
    add_bullet("Docker container running node:22-alpine deployed on a Dedicated VPS (69.62.106.189) running Dokploy on Docker Swarm.", "Production Host:")
    add_bullet("Data directory (/app/data) is mapped to persistent Docker volume odwadini-pontuo-data to ensure zero data loss across redeployments.", "Data Persistence:")
    add_bullet("Pushing to git master triggers GitHub Actions (.github/workflows/deploy.yml) to call the Dokploy auto-deploy webhook.", "Automated CI/CD:")

    doc.add_page_break()

    # ==================== SECTION 2 ====================
    style_heading1("2. The New Marketplace Paradigm: Vision & Scope")
    add_p(
        "While the current platform excels as a searchable digital directory with WhatsApp click-to-chat links, the strategic objective "
        "is to transform Ghana Local Markets into an **end-to-end transactional marketplace**. The core challenge in African informal trade "
        "is that buyers want the wide selection and bargaining prices of open-air markets, but hate the heat, crowds, traffic, parking stress, "
        "and risk of counterfeit items. At the same time, market queens have top-tier produce and fabrics but cannot use complex seller dashboards."
    )

    style_heading2("2.1 High-Level Transformation Architecture")
    
    add_callout(
        "Current Model vs. Future Managed Hyperlocal Marketplace",
        "• CURRENT (Directory Model): Buyer browses directory -> clicks WhatsApp link -> chats with trader directly -> negotiates payment and rider on their own. (High friction, no platform revenue, high buyer drop-off).\n\n"
        "• FUTURE (Managed Marketplace): Buyer searches & adds products to cart -> pays securely via MoMo/Card -> GLM Operations Desk verifies item -> GLM Field Runner collects & packs in branded packaging -> GLM Dispatch Rider delivers to doorstep -> Trader is credited instantly. (Zero friction, 100% brand control, platform monetization)."
    )

    style_heading2("2.2 The Three User Personas")
    
    personas_tbl = doc.add_table(rows=4, cols=3)
    p_headers = ["Persona", "Pain Points & Needs", "GLM Platform Solution"]
    for i, h in enumerate(p_headers):
        personas_tbl.rows[0].cells[i].paragraphs[0].text = h

    p_data = [
        ("The Market Trader\n(Auntie Mansa - Makola)", 
         "• Busy from 6 AM to 6 PM with foot traffic.\n• Non-smartphone or low digital literacy.\n• Struggles to calculate delivery charges.\n• Afraid of MoMo scams & delayed payments.",
         "• Assigned dedicated GLM Field Agent.\n• Zero tech required; agent handles listings.\n• Cash/MoMo payment upon item pickup.\n• Access to corporate and overseas bulk buyers."),
        ("The Urban Buyer\n(Kwame - Professional in East Legon)", 
         "• Wants fresh market prices (gari, snails, yam, GTP fabric).\n• No time to spend 4 hours in Makola traffic.\n• Demands verified freshness, hygiene, and safe delivery.",
         "• 1-stop mobile app & web storefront.\n• Clean search, fair prices, transparent delivery fee.\n• Tamper-proof branded packaging & real-time tracking."),
        ("The GLM Field Agent\n(Kofi - Youth Entrepreneur)", 
         "• Energetic local youth familiar with market alleys.\n• Needs steady income and digital skills.\n• Builds relationships with stall owners.",
         "• Equipped with GLM Agent Mobile App.\n• Earns onboard commission (GH₵ 10-20 per active stall) + % bonus on monthly sales volume from their cluster.")
    ]
    for idx, (p1, p2, p3) in enumerate(p_data, start=1):
        personas_tbl.rows[idx].cells[0].paragraphs[0].text = p1
        personas_tbl.rows[idx].cells[1].paragraphs[0].text = p2
        personas_tbl.rows[idx].cells[2].paragraphs[0].text = p3

    style_table(personas_tbl, header_bg=HEX_PRIMARY, col_widths=[1.5, 2.5, 2.5])

    doc.add_page_break()

    # ==================== SECTION 3 ====================
    style_heading1("3. Assisted Commerce & The Ground-Agent Network")
    add_p(
        "The ground-agent network is the operational linchpin of Ghana Local Markets. Without physical agents in the markets, an informal "
        "marketplace will suffer from stale pricing, ghost inventory, and lack of seller responsiveness."
    )

    style_heading2("3.1 Agent Territory & Cluster Organization")
    add_bullet("Each market is partitioned into defined operational zones. For example, Makola is partitioned into Okaishie (Fabrics/Jewelry), 31st December Market (Vegetables/Perishables), Rawlings Park (Cosmetics/Grains), and Cowlane (Electronics/Hardware).", "Market Zoning:")
    add_bullet("Each Field Agent is assigned a manageable cluster of 30 to 50 market traders within a specific alley. The agent visits every stall in their cluster at least 3 times a week.", "Trader Cluster Allocation:")
    add_bullet("Agents are vetted young professionals, polytechnic graduates, or trusted children of market women who know the local dialect (Twi, Ga, Ewe, Hausa) and market etiquette.", "Agent Profile:")

    style_heading2("3.2 The Field Onboarding Workflow")
    add_p("When an agent onboards a new market stall, they execute a standardized 5-step digital intake using the **GLM Field Agent App**:")
    
    add_bullet("Agent captures trader name, national Ghana Card number, mobile phone, and primary registered Mobile Money (MTN/Telecel) number.", "Step 1: Identity & Payment KYC:")
    add_bullet("The physical stall number, alley name, market landmark, and GPS pin are logged so runners can find the stall in under 3 minutes.", "Step 2: Stall Geotagging & Mapping:")
    add_bullet("Agent uses their smartphone camera (with GLM lightbox/background removal assistant) to photograph the trader's top 5 to 10 best-selling items.", "Step 3: High-Quality Product Photography:")
    add_bullet("Agent records wholesale and retail price, measurement units (e.g., 'Olunka', 'Paint bucket', '6-yard piece', 'Box of 12'), and standard availability.", "Step 4: Pricing & Unit Calibration:")
    add_bullet("A durable, weather-resistant sticker is affixed to the stall: 'Verified Ghana Local Markets Partner • Stall ID: MAK-402'. Trader receives an SMS confirmation in Twi/English.", "Step 5: Stall Plaque & QR Code Tagging:")

    style_heading2("3.3 Agent Compensation & Incentive Model")
    add_p("To guarantee high agent morale and zero ghost listings, compensation is split into active performance tiers:")

    agent_comp_tbl = doc.add_table(rows=5, cols=3)
    ac_headers = ["Incentive Tier", "Structure & Metrics", "Target Monthly Payout"]
    for i, h in enumerate(ac_headers):
        agent_comp_tbl.rows[0].cells[i].paragraphs[0].text = h

    ac_data = [
        ("Tier 1: Onboarding Bounty", "GH₵ 15 per verified stall with at least 5 approved product listings with photos and accurate pricing.", "GH₵ 600 - GH₵ 750 (40-50 stalls)"),
        ("Tier 2: Sales Commission", "1.5% to 2.5% recurring commission on every completed order fulfilled from their assigned trader cluster.", "GH₵ 800 - GH₵ 1,800 based on GMV"),
        ("Tier 3: Price Accuracy Bonus", "Monthly audit bonus if mystery shopper audits show less than 5% price discrepancy across their cluster.", "GH₵ 300 monthly bonus"),
        ("Tier 4: Runner Pick-up Fee", "GH₵ 3 to GH₵ 5 per order when the agent personally executes the physical pick-and-pack runner task at the stall.", "GH₵ 400 - GH₵ 700")
    ]
    for idx, (t1, t2, t3) in enumerate(ac_data, start=1):
        agent_comp_tbl.rows[idx].cells[0].paragraphs[0].text = t1
        agent_comp_tbl.rows[idx].cells[1].paragraphs[0].text = t2
        agent_comp_tbl.rows[idx].cells[2].paragraphs[0].text = t3

    style_table(agent_comp_tbl, header_bg=HEX_SECONDARY, col_widths=[1.8, 2.7, 2.0])

    doc.add_page_break()

    # ==================== SECTION 4 ====================
    style_heading1("4. The Managed Middle Layer & Concierge Fulfillment")
    add_p(
        "The **Middle Layer** is the operational and software bridge that prevents chaos. Traditional e-commerce relies on seller self-fulfillment; "
        "Ghana Local Markets assumes full responsibility for product inspection, packaging, branding, and last-mile dispatch."
    )

    style_heading2("4.1 End-to-End Order Lifecycle Workflow")

    add_callout(
        "The 7-Stage Concierge Fulfillment Chain",
        "Stage 1: Order Placement (Buyer places order online or on Mobile App; pays via MoMo or Card into GLM Escrow).\n\n"
        "Stage 2: Ops Desk Routing (GLM Order Engine splits multi-vendor items by market and assigns pick-lists to ground runners).\n\n"
        "Stage 3: Physical Stall Pick (GLM Runner arrives at Stall C-42, shows digital order slip, verifies item quality, hands trader MoMo payment or receipt voucher).\n\n"
        "Stage 4: Hub Inspection & Quality Check (Runner brings item to the GLM Market Consolidation Hub at the edge of the market; weights, seal integrity, and fabric quality are inspected).\n\n"
        "Stage 5: Branded Packaging (Goods are placed in eco-friendly branded Ghana Local Markets bags/boxes with tamper-evident seals and custom customer invoice).\n\n"
        "Stage 6: Dispatch Rider Hand-off (Dedicated or partner dispatch riders e.g., Swoove, Fez, Bolt Business, or in-house GLM fleet pick up consolidated deliveries).\n\n"
        "Stage 7: Doorstep Delivery & Feedback (Customer receives order, verifies tamper seal, signs electronically on rider app; trader funds released from escrow)."
    )

    style_heading2("4.2 Market Consolidation Hubs (Micro-Fulfillment Pods)")
    add_p(
        "Instead of riders weaving through crowded Makola or Kejetia pedestrian paths, GLM establishes a **Market Micro-Pod** "
        "(a secure kiosk, container office, or leased stall near the market lorry station or perimeter parking lot).",
        bold_prefix="The Micro-Pod Concept:"
    )
    add_bullet("Functions as the runner drop-off point where produce is weighed, washed/packaged (if vegetables), or boxed.", "Quality Control Station:")
    add_bullet("Stocked with branded GLM carrier bags, temperature-insulating bags for fresh fish/meat, and tamper-proof stickers.", "Branded Packaging Inventory:")
    add_bullet("Motorbike dispatch riders simply pull up to the Pod perimeter, receive the consolidated packages, and depart immediately without traffic delays.", "Rider Staging Area:")

    style_heading2("4.3 Branded Packaging & Customer Unboxing Experience")
    add_p("To build a household consumer brand, packaging must stand out and convey hygiene, premium local pride, and authenticity:")
    add_bullet("High-durability kraft paper carrier bags printed in GLM Forest Green and Royal Gold with the slogan 'Yɛn Dwam, Yɛn Dikan'.", "Standard Dry Goods & Fabrics:")
    add_bullet("Heavy-duty food-grade bio-degradable sealed pouches with ventilation for tomatoes, garden eggs, plantains, and peppers.", "Fresh Produce & Tubers:")
    add_bullet("Thermal-insulated vacuum bags with cold ice-gel packs ensuring safe transit from Makola/Takoradi to suburban homes in East Legon, Tema, or Spintex.", "Chilled Smoked Fish & Meats:")
    add_bullet("Every bag sealed with a tamper-evident holographic sticker displaying the QR code linking to the customer's digital receipt and trader feedback rating.", "Tamper-Evident Security Seal:")

    doc.add_page_break()

    # ==================== SECTION 5 ====================
    style_heading1("5. Financial Architecture, Payments & Economics")
    add_p(
        "Trust is the currency of the informal market. The payment and revenue architecture must guarantee zero financial risk for both "
        "the market trader (who cannot afford bad debts) and the customer (who fears paying upfront for subpar items)."
    )

    style_heading2("5.1 Integrated Payment Flow & Escrow Mechanism")
    add_bullet("Customers pay via MTN Mobile Money, Telecel Cash, AT Money, Debit/Credit Card (Visa/Mastercard), or Ghana QR via certified gateways (Paystack / Hubtel Ghana).", "Customer Inflow:")
    add_bullet("Customer funds are held in the GLM Escrow Holding Account until the runner verifies physical item inspection at the stall.", "Escrow Holding:")
    add_bullet("Upon runner verification, the trader's cost price is instantly pushed via Mobile Money Bulk Payout API directly to the trader's MoMo wallet with zero deduction fees for the trader.", "Instant Trader MoMo Payout:")
    add_bullet("For high-trust returning customers, GLM offers 'Cash on Delivery' managed strictly by GLM vetted riders with digital POS/MoMo collection.", "Managed Cash-on-Delivery:")

    style_heading2("5.2 Unit Economics & Platform Revenue Streams")
    
    rev_tbl = doc.add_table(rows=6, cols=3)
    r_headers = ["Revenue Stream", "Pricing Structure", "Projected Margin / Contribution"]
    for i, h in enumerate(r_headers):
        rev_tbl.rows[0].cells[i].paragraphs[0].text = h

    r_data = [
        ("Marketplace Commission / Markup", 
         "8% to 15% built into the consumer retail price (e.g. Trader wholesale price GH₵ 100 -> GLM listing GH₵ 112).", 
         "Core gross profit on every transacted order."),
        ("Delivery & Concierge Logistics Fee", 
         "Base fee GH₵ 20 - GH₵ 45 (scaled by distance from market hub to delivery zone in Greater Accra/Kumasi).", 
         "Covers runner pickup fee + rider delivery payout with 15% logistics margin."),
        ("Branded Packaging Surcharge", 
         "Flat GH₵ 3.00 to GH₵ 6.00 per order for premium biodegradable packaging & cold packs.", 
         "Covers packaging cost + 30% packaging margin."),
        ("Premium Vendor Directory Placement", 
         "GH₵ 50 / month for top banner placement, verified badge highlight, and featured product carousel.", 
         "Pure high-margin software recurring revenue from high-volume traders."),
        ("Corporate & Diaspora Bulk Sourcing", 
         "5% - 8% procurement fee for catering firms, hotels, schools, and diaspora families ordering monthly foodstuff supplies.", 
         "High basket size (GH₵ 1,500 – GH₵ 5,000 per order).")
    ]
    for idx, (t1, t2, t3) in enumerate(r_data, start=1):
        rev_tbl.rows[idx].cells[0].paragraphs[0].text = t1
        rev_tbl.rows[idx].cells[1].paragraphs[0].text = t2
        rev_tbl.rows[idx].cells[2].paragraphs[0].text = t3

    style_table(rev_tbl, header_bg=HEX_PRIMARY, col_widths=[2.0, 2.5, 2.0])

    doc.add_page_break()

    # ==================== SECTION 6 ====================
    style_heading1("6. Mobile Application Strategy & Experience")
    add_p(
        "While the progressive web app (PWA) serves web visitors, a native mobile application suite is essential for push notifications, "
        "low-latency mobile payments, offline agent operations, and rider navigation."
    )

    style_heading2("6.1 Dual Mobile App Architecture (Flutter Framework)")
    add_p(
        "We recommend building with **Flutter (Dart)**. Flutter enables a single codebase for both iOS and Android with native performance, "
        "robust camera/GPS hardware control, offline SQLite caching, and rich animations matching our branding.",
        bold_prefix="Framework Choice:"
    )

    style_heading2("6.2 App 1: The 'Ghana Local Markets' Customer App")
    add_bullet("Clean, image-rich catalog categorized by market and commodity. Powerful instant search with local keywords ('Gari Foto', 'Kontomire', 'Bonwire Kente', 'Shea butter').", "Intuitive Marketplace Browse:")
    add_bullet("Ability to bundle products from different stalls within Makola or Kejetia into a single consolidated checkout basket.", "Multi-Stall Smart Cart:")
    add_bullet("Customers can write specific instructions: 'Select hard yellow plantain, not overripe' or 'Cut beef into medium stew pieces'.", "Bargaining & Custom Request Notes:")
    add_bullet("Live visual tracking from 'Runner Collecting from Stall' -> 'Quality Inspected at Hub' -> 'Rider En Route' -> 'Arrived'.", "Real-Time Order Tracking:")
    add_bullet("Biometric 1-tap checkout linked to MTN MoMo, Telecel Cash, and cards with biometric authentication.", "Seamless In-App Payments:")

    style_heading2("6.3 App 2: The 'GLM Field Agent & Runner Ops' App")
    add_bullet("Allows field agents to register stalls, take photos, and record pricing even deep in market alleys where 4G cellular signal drops; syncs automatically once reconnected.", "Offline-First Data Synchronization:")
    add_bullet("Shows the exact stall number, alley landmark, and trader phone number for rapid pick-and-pack fulfillment.", "Visual Stall Navigation:")
    add_bullet("Agents can scan a trader's stall QR code to verify pickup and trigger automated MoMo payout.", "QR Code Verification:")
    add_bullet("Transparent ledger displaying daily onboardings, pending commissions, and completed delivery runner fees.", "Agent Earnings Wallet:")

    style_heading2("6.4 USSD & SMS Fallback for Low-Tech Market Queens")
    add_p(
        "For older market women without smartphones, GLM integrates a lightweight **USSD (`*920#`) / Interactive Voice Response (IVR)** fallback. "
        "When an order is placed, an automated system calls the trader or sends an SMS in Twi: 'Auntie Mansa, GLM has an order for 2 Olunka Gari. Press 1 to confirm'. "
        "The runner is dispatched immediately once confirmed.",
        bold_prefix="The Zero-Tech Inclusivity Layer:"
    )

    doc.add_page_break()

    # ==================== SECTION 7 ====================
    style_heading1("7. Technical Architecture & System Migration Plan")
    add_p(
        "The current server is an ultra-fast, zero-dependency Node.js app utilizing a flat-file JSON database (`submissions.json`). "
        "To scale to thousands of concurrent buyers, multi-vendor shopping carts, and financial transactions, we will systematically "
        "graduate the architecture while maintaining backward compatibility."
    )

    style_heading2("7.1 Target Enterprise Tech Stack")
    
    stack_tbl = doc.add_table(rows=8, cols=3)
    s_headers = ["Layer", "Target Technology", "Technical Rationale & Capabilities"]
    for i, h in enumerate(s_headers):
        stack_tbl.rows[0].cells[i].paragraphs[0].text = h

    s_data = [
        ("Core Backend API", "Node.js (TypeScript) + Fastify / Express", "High concurrency, type-safe order orchestration, clean domain-driven architecture."),
        ("Primary Database", "PostgreSQL (via Supabase or Managed RDS)", "ACID compliance for financial transactions, multi-table joins (traders, products, orders, payouts)."),
        ("Cache & Queuing", "Redis + BullMQ", "Managing high-volume order dispatch queues, runner notifications, and catalog search caching."),
        ("Search Engine", "MeiliSearch / Algolia", "Instant typo-tolerant search across Ghanaian product dialects and market slang."),
        ("Payment Engine", "Paystack & Hubtel APIs", "Full support for Ghanaian MoMo networks (MTN, Telecel, AT) with webhook callbacks and bulk disbursements."),
        ("Mobile Client", "Flutter (Dart)", "Single codebase for iOS & Android with offline-first local SQLite and background location tracking."),
        ("Cloud Infrastructure", "Dokploy / Docker Swarm (VPS 69.62.106.189)", "Already live, containerized, zero-downtime rolling deploys with automated GitHub Actions.")
    ]
    for idx, (t1, t2, t3) in enumerate(s_data, start=1):
        stack_tbl.rows[idx].cells[0].paragraphs[0].text = t1
        stack_tbl.rows[idx].cells[1].paragraphs[0].text = t2
        stack_tbl.rows[idx].cells[2].paragraphs[0].text = t3

    style_table(stack_tbl, header_bg=HEX_PRIMARY, col_widths=[1.5, 2.5, 2.5])

    style_heading2("7.2 Target Relational Database Schema Design")
    add_p("The system will transition to relational database models designed for multi-vendor assisted e-commerce:")
    add_bullet("Stores market, zone, stall code, GPS, owner identity, Ghana Card, payout MoMo number, and verification status.", "Markets & Stalls Table:")
    add_bullet("Linked to stalls; includes title, dialect tags (Twi/Ga), standard price, wholesale price, unit type, stock status, and photo gallery.", "Products & Inventory Table:")
    add_bullet("Records agent KYC, assigned market cluster, total onboarding count, commission balance, and payout ledger.", "Agents & Runners Table:")
    add_bullet("Captures customer details, delivery address, sub-items, vendor split-allocations, total GMV, delivery fee, and payment status.", "Orders & Line Items Table:")
    add_bullet("Audit log tracking customer escrow charge, runner payout, trader MoMo payout, platform commission, and transaction hash.", "Financial Transactions & Escrow Table:")

    doc.add_page_break()

    # ==================== SECTION 8 ====================
    style_heading1("8. Operations, Quality Assurance & Legal Framework")
    add_p(
        "E-commerce in informal fresh food and open markets encounters operational hurdles that traditional retail platforms do not face. "
        "A strict operational protocol ensures consistent customer satisfaction and prevents disputes."
    )

    style_heading2("8.1 Quality Assurance (QA) Protocols by Category")
    add_bullet("Runners are trained to reject over-ripe, bruised, or wilted produce. Items are calibrated using digital hanging scales at the Market Hub to ensure true weight matches customer orders.", "Perishable Foodstuffs & Vegetables:")
    add_bullet("Smoked fish (e.g., Makola herrings, salmon) and meats are inspected for dryness, absence of mold, and proper smoking; packed in hermetic food bags.", "Fish, Poultry & Meats:")
    add_bullet("Guaranteed authentic original GTP, Woodin, Printex, and Bonwire Kente. Runners check for manufacturer authenticity stamps to prevent counterfeit synthetic imports.", "Fabrics & Textiles:")

    style_heading2("8.2 Dispute Resolution & Market Queen Alliances")
    add_p(
        "Rather than treating market women as anonymous gig workers, GLM builds direct alliances with the **Market Queens (Ohemmaa)**. "
        "A formal Memorandum of Understanding (MOU) is established with Market Associations, guaranteeing them that GLM enhances local market trade "
        "without displacing traditional customs.",
        bold_prefix="The Market Queen Partnership:"
    )
    add_bullet("In the rare event of price disagreement or damaged goods, the local Market Queen representative mediates.", "Community Mediation:")
    add_bullet("If a customer receives unsatisfactory produce, GLM issues an instant refund or redelivery within 3 hours from the Market Hub without penalizing the customer.", "100% Freshness Guarantee:")

    doc.add_page_break()

    # ==================== SECTION 9 ====================
    style_heading1("9. Phased Execution Roadmap & Timeline")
    add_p(
        "To ensure sustainable execution, capital efficiency, and rapid feedback loops, we divide the roadmap into 4 progressive phases "
        "spanning a 12-month horizon."
    )

    roadmap_tbl = doc.add_table(rows=5, cols=4)
    rm_headers = ["Phase", "Timeframe", "Strategic Focus", "Key Deliverables & KPIs"]
    for i, h in enumerate(rm_headers):
        roadmap_tbl.rows[0].cells[i].paragraphs[0].text = h

    rm_data = [
        ("Phase 1:\nFoundation &\nPilot Launch", 
         "Month 1 – 2\n(Weeks 1-8)", 
         "Makola Market Concierge Pilot & Web Cart Upgrade", 
         "• Upgrade existing Web Portal with cart & checkout.\n• Integrate Paystack/Hubtel Ghana MoMo.\n• Pilot 10 Field Agents in Makola (Okaishie & 31st Dec).\n• Establish Makola Hub Micro-Pod.\n• Goal: 50 completed deliveries/week."),
        ("Phase 2:\nMobile Apps &\nLogistics Scaling", 
         "Month 3 – 5\n(Weeks 9-20)", 
         "Cross-Platform Mobile App Suite & Rider Dispatch", 
         "• Launch Ghana Local Markets Buyer Mobile App (iOS/Android).\n• Launch Field Agent & Runner Ops App.\n• Onboard 200 additional vendors across Makola & Kaneshie.\n• Integrate automated dispatch API (Swoove/in-house).\n• Goal: 250 deliveries/week."),
        ("Phase 3:\nRegional Expansion\n(Ashanti / Kejetia)", 
         "Month 6 – 8\n(Weeks 21-32)", 
         "Replicating Model to Kejetia & Techiman Markets", 
         "• Deploy Kumasi Operations Hub at Kejetia Market.\n• Onboard 300 Kumasi/Techiman traders.\n• Launch inter-city bus cargo logistics (Accra <-> Kumasi).\n• USSD (*920#) trader confirmation fallback.\n• Goal: 1,000 deliveries/week."),
        ("Phase 4:\nNational Scale &\nFintech Services", 
         "Month 9 – 12\n(Weeks 33-48)", 
         "All 8 Markets + Susu Digital Credit Integration", 
         "• Full national coverage: Tamale, Takoradi, Agbogbloshie, Cape Coast.\n• Micro-credit & Susu savings integration for high-performing traders.\n• Corporate catering B2B procurement division.\n• Goal: 5,000+ orders/week.")
    ]
    for idx, (t1, t2, t3, t4) in enumerate(rm_data, start=1):
        roadmap_tbl.rows[idx].cells[0].paragraphs[0].text = t1
        roadmap_tbl.rows[idx].cells[1].paragraphs[0].text = t2
        roadmap_tbl.rows[idx].cells[2].paragraphs[0].text = t3
        roadmap_tbl.rows[idx].cells[3].paragraphs[0].text = t4

    style_table(roadmap_tbl, header_bg=HEX_PRIMARY, col_widths=[1.3, 1.2, 2.0, 2.0])

    doc.add_page_break()

    # ==================== SECTION 10 ====================
    style_heading1("10. Risk Management & Strategic Mitigations")
    
    risk_tbl = doc.add_table(rows=5, cols=3)
    rk_headers = ["Identified Risk Factor", "Severity & Likelihood", "Mitigation Strategy & Safeguards"]
    for i, h in enumerate(rk_headers):
        risk_tbl.rows[0].cells[i].paragraphs[0].text = h

    rk_data = [
        ("Market Price Volatility\n(Foodstuffs price changes)", 
         "Medium Severity\nHigh Likelihood", 
         "• Field agents update commodity benchmark prices every morning at 7:00 AM.\n• Dynamic buffer markup (+5%) absorbs intraday fluctuations.\n• Real-time runner price confirmation before charging final escrow balance."),
        ("Agent Fraud / Side-Deals\n(Agent colluding with traders)", 
         "High Severity\nMedium Likelihood", 
         "• Mandatory QR code scan at stall.\n• Mystery shopper spot checks.\n• Random runner rotation so the same runner doesn't always pick from the same friend's stall.\n• Ghana Card KYC on all agents with bonded guarantors."),
        ("Traffic Delays & Perishable Spoilage", 
         "High Severity\nMedium Likelihood", 
         "• Thermal insulated bags with freeze-gel packs for fish and meats.\n• Geographically zoned dispatch routing (orders routed strictly to nearest market cluster).\n• Guaranteed 2-hour express delivery option for perishables."),
        ("Trader Resistance to Tech / Distrust", 
         "Medium Severity\nMedium Likelihood", 
         "• Zero tech burden on the trader: GLM does not force apps on market women.\n• Immediate cash/MoMo payment upon item pickup.\n• Leverage the prestige of 360 Group Ltd's annual Odwadini Mpuntuo Wellness Day to foster trust.")
    ]
    for idx, (t1, t2, t3) in enumerate(rk_data, start=1):
        risk_tbl.rows[idx].cells[0].paragraphs[0].text = t1
        risk_tbl.rows[idx].cells[1].paragraphs[0].text = t2
        risk_tbl.rows[idx].cells[2].paragraphs[0].text = t3

    style_table(risk_tbl, header_bg=HEX_SECONDARY, col_widths=[1.8, 1.5, 3.2])

    style_heading2("10.1 Strategic Conclusion & Next Steps")
    add_p(
        "The **Ghana Local Markets** platform possesses all the ingredients for monumental success in West Africa: an authentic connection to "
        "informal market traders, a powerful established web and vendor baseline, and a realistic assisted-commerce operational model that respects "
        "the local realities of Ghanaian markets.",
        bold_prefix="Final Strategic Synthesis:"
    )
    add_p(
        "By implementing the **Managed Middle Layer** and empowering youth **Field Agents**, 360 Group Ltd will build not just a directory, "
        "but the definitive national e-commerce bridge between Ghana's vibrant traditional open markets and modern digital consumers.",
        bold_prefix="The Way Forward:"
    )

    # Save Document
    output_filename = "Ghana_Local_Markets_Master_Project_Plan.docx"
    doc.save(output_filename)
    print(f"Document successfully created and saved to: {output_filename}")

if __name__ == "__main__":
    create_document()
