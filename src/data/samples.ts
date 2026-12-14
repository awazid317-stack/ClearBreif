import type { SourceType } from '../types';

export interface SampleDocumentInput {
  id: string;
  label: string;
  title: string;
  sourceType: SourceType;
  description: string;
  content: string;
}

/**
 * Raw sample text inputs only — clicking a sample fills the form so the user
 * can run real Gemini analysis with one click during testing or demos.
 */
export const SAMPLE_DOCUMENTS: SampleDocumentInput[] = [
  {
    id: 'internship-email',
    label: 'Internship Offer Email',
    title: 'Software Intern Selection Notice',
    sourceType: 'email',
    description: 'Contains urgency pressure, an upfront fee, and missing company details.',
    content: `From: hr-onboarding-global@outlook-mail.org
Subject: URGENT: Final Selection — Remote Software Engineering Internship (Batch 2027)
Date: December 12, 2026

Dear Candidate,

Congratulations! Based on your profile, you have been shortlisted for our 3-month Remote Software Engineering Internship with a monthly stipend of $1,200 (approx. INR 1,00,000/month). No further technical interview is required.

To confirm your seat and generate your official Offer Letter and Training Certificate ID, you must complete a refundable "Portal Verification & Kit Registration Fee" of $49 (INR 4,100) via instant UPI or gift card transfer within 48 hours (by December 14, 2026, 6:00 PM).

Please also reply immediately with the following details:
- Full legal name and date of birth
- Scanned copy of Passport or National ID
- Personal bank account number and routing code for stipend setup

Note: Seats are filled on a first-come, first-served basis. Failure to pay by December 14, 2026 will automatically cancel your offer. Refund policy details will be shared after onboarding finishes.

Regards,
Talent Desk
Global Tech Internships`,
  },
  {
    id: 'scholarship-notice',
    label: 'Scholarship Notice',
    title: 'Merit Scholarship Renewal Guidelines 2027',
    sourceType: 'text',
    description: 'Official-style notice with GPA rules, deadlines, and required documents.',
    content: `NORTHFIELD INSTITUTE OF TECHNOLOGY
Office of Student Financial Aid — Notice Ref: FIN-2026-118

Merit Scholarship Renewal Notice (Spring 2027 Semester)

All current recipients of the Dean's Merit Scholarship (50% tuition waiver, valued at $6,400 per semester) must complete renewal verification before the Spring 2027 fee cycle.

Eligibility Requirements:
1. Maintain a minimum cumulative GPA of 3.40 on a 4.00 scale at the end of Fall 2026.
2. Complete at least 12 graded credit hours during the Fall 2026 semester with no failing grades.
3. Have zero unresolved disciplinary or academic integrity holds.
4. Submit a 250-word academic progress statement endorsed by your department advisor.

Important Dates:
- Portal opens for renewal upload: December 15, 2026
- Department advisor endorsement deadline: January 6, 2027
- Final student submission deadline: January 12, 2027 (11:59 PM)
- Scholarship award confirmation emails: January 22, 2027
- Spring tuition balance due date: January 30, 2027

Fees: There is NO application or renewal fee for this scholarship.
Late Policy: Renewals submitted after January 12, 2027 are not guaranteed and may defer to the next academic cycle unless a written medical extension is approved prior to the deadline.

Contact: financialaid@northfield.edu | Student Services Building, Room 204`,
  },
  {
    id: 'lease-notice',
    label: 'Lease Renewal Notice',
    title: 'Apartment Lease Renewal & Rent Revision',
    sourceType: 'text',
    description: 'Residential notice with rent increase, deposit top-up, and auto-renewal clause.',
    content: `HARBORVIEW RESIDENTIAL MANAGEMENT
Lease Renewal Offer — Unit 4B, 210 Oak Street

Dear Resident,

Your current 12-month residential lease expires on January 31, 2027. We would be pleased to offer you a renewal term from February 1, 2027 through January 31, 2028 under the following revised terms:

Financial Terms:
- Revised Monthly Rent: $1,850/month (up from $1,700/month — an 8.8% increase).
- Additional Security Deposit Top-Up: $150 due by January 25, 2027 to match the new monthly rent rate.
- Late Rent Charge: $75 flat fee if rent is not received by the 5th day of the month.
- Parking Addendum: $95/month optional reserved garage space.

Notice & Renewal Clause:
You must notify Harborview Management in writing by December 28, 2026 whether you accept the renewal or intend to vacate on January 31, 2027. If no written notice is received by December 28, 2026, your tenancy will automatically convert to a month-to-month lease at $2,050/month requiring 60 days' written notice to terminate.

Maintenance Terms: Routine appliance repairs remain covered by management. Tenant is responsible for replacement of light bulbs, air filters, and damages beyond normal wear and tear. Utility allocation for water and trash is billed separately based on building usage and is not capped in this addendum.`,
  },
];
