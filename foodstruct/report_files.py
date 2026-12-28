"""Admin report ko PDF / DOCX / CSV file mein badlo.

Teeno formats ek hi report dict (foodstruct.analytics.build_report)
se bante hain, is liye numbers har format mein ek jaise hote hain.
PDF ke liye reportlab, DOCX ke liye python-docx (dono free/open
source, requirements.txt mein hain), CSV stdlib se banta hai.
Imports function ke andar hain taake library na ho to baaki API
phir bhi chalti rahe.
"""

import csv
import io


def _row_label(row):
    return row.get("date") or row.get("week") or row.get("month") or ""


def _sections(report):
    """Report ko (title, headers, rows) sections mein todo — teeno
    formats yehi sections istemal karte hain."""
    summary = report["summary"]
    return [
        ("Summary", ["Metric", "Value"], [
            ["Period", report["period"]],
            ["From", report["from"]],
            ["To", report["to"]],
            ["Total Orders", summary["orders"]],
            ["Revenue (Rs.)", summary["revenue"]],
            ["Completed Orders", summary["completed"]],
            ["Pending Orders", summary["pending"]],
            ["Cancelled Orders", summary["cancelled"]],
            ["Active Customers", summary["customers_active"]],
            ["New Customers", summary["new_customers"]],
        ]),
        ("Orders by Period",
         ["Period", "Orders", "Revenue (Rs.)", "Completed", "Pending",
          "Cancelled"],
         [[_row_label(r), r["orders"], r["revenue"], r["completed"],
           r["pending"], r["cancelled"]] for r in report["rows"]]),
        ("Restaurant Performance",
         ["Restaurant", "Orders", "Completed", "Revenue (Rs.)"],
         [[r["restaurant"], r["orders"], r["completed"], r["revenue"]]
          for r in report["restaurant_performance"]]),
        ("Popular Items",
         ["Item", "Restaurant", "Quantity", "Revenue (Rs.)"],
         [[i["item"], i["restaurant"], i["quantity"], i["revenue"]]
          for i in report["popular_items"]]),
        ("Status Summary", ["Status", "Count"],
         [[s["status"], s["count"]] for s in report["status_summary"]]),
    ]


def render_csv(report):
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["FoodStruct Report"])
    writer.writerow(["Smart Food Ordering. Intelligent Delivery. "
                     "Real-Time Control."])
    writer.writerow([report.get("revenue_note", "")])
    writer.writerow([])
    for title, headers, rows in _sections(report):
        writer.writerow([title])
        writer.writerow(headers)
        writer.writerows(rows)
        writer.writerow([])
    return buffer.getvalue().encode("utf-8")


def render_pdf(report):
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import (
        Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
    )

    buffer = io.BytesIO()
    document = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=15 * mm, rightMargin=15 * mm,
        topMargin=15 * mm, bottomMargin=15 * mm,
        title="FoodStruct Report",
    )
    styles = getSampleStyleSheet()
    crimson = colors.HexColor("#C8102E")  # FoodStruct brand red
    story = [
        Paragraph("FoodStruct Report", styles["Title"]),
        Paragraph(
            "Smart Food Ordering. Intelligent Delivery. Real-Time Control.",
            styles["Normal"],
        ),
        Paragraph(report.get("revenue_note", ""), styles["Normal"]),
        Spacer(1, 6 * mm),
    ]
    for title, headers, rows in _sections(report):
        story.append(Paragraph(title, styles["Heading2"]))
        table = Table(
            [[str(cell) for cell in headers]]
            + [[str(cell) for cell in row] for row in rows],
            repeatRows=1, hAlign="LEFT",
        )
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), crimson),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#DDDDDD")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [colors.white, colors.HexColor("#F7F7F7")]),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ]))
        story.append(table)
        story.append(Spacer(1, 5 * mm))
    document.build(story)
    return buffer.getvalue()


def render_docx(report):
    from docx import Document

    document = Document()
    document.add_heading("FoodStruct Report", level=0)
    document.add_paragraph(
        "Smart Food Ordering. Intelligent Delivery. Real-Time Control."
    )
    document.add_paragraph(report.get("revenue_note", ""))
    for title, headers, rows in _sections(report):
        document.add_heading(title, level=1)
        table = document.add_table(rows=1, cols=len(headers))
        table.style = "Light Grid Accent 1"
        for index, header in enumerate(headers):
            table.rows[0].cells[index].text = str(header)
        for row in rows:
            cells = table.add_row().cells
            for index, value in enumerate(row):
                cells[index].text = str(value)
    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


RENDERERS = {"csv": render_csv, "pdf": render_pdf, "docx": render_docx}
MEDIA_TYPES = {
    "csv": "text/csv",
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument"
            ".wordprocessingml.document",
}
