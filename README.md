# Salon Booking Automation

WhatsApp-based salon booking automation built with n8n, enabling clients to create, confirm, cancel, and enquire about appointments through an AI-powered chatbot.

---

## Problem Statement

The salon's existing appointment management process relies heavily on manual intervention from the salon owner. From the moment a client requests an appointment, the owner is responsible for communicating with the client, checking the booking calendar for availability, confirming appointment details, creating calendar entries, and manually handling booking modifications or cancellations.

This creates an unnecessary administrative workload, requiring the owner to dedicate significant time to repetitive booking-related activities that could otherwise be automated. It also introduces potential inefficiencies, such as delayed responses, scheduling conflicts, missed booking requests, and reduced availability to attend to other important business operations.

Following discussions and an analysis of the salon's existing booking process, an opportunity was identified to automate the entire appointment management lifecycle, from the initial client enquiry through to booking confirmation, modification, cancellation, and appointment management.

The objective is to introduce an automated booking workflow that allows clients to independently interact with a conversational assistant through WhatsApp, while the system handles the underlying scheduling operations and calendar management.

By automating routine booking interactions for clients who already know which services they require and when they would like to book, the salon owner can shift their attention away from administrative tasks and focus on broader business operations, customer experience, and clients who require personalised assistance or human intervention.

Ultimately, the goal is to minimise manual involvement in routine appointment management while maintaining an efficient, reliable, and client-friendly booking experience.

---

## Objectives

- Automate the salon's appointment booking process.
- Allow clients to interact with the booking system through WhatsApp.
- Enable clients to request new appointments.
- Automate appointment availability checking.
- Confirm bookings and create calendar entries automatically.
- Allow clients to enquire about existing bookings.
- Support appointment cancellations and modifications.
- Use AI to interpret natural-language client messages.
- Process image-based enquiries, including hairstyle identification and image analysis.
- Reduce the salon owner's administrative workload.
- Escalate complex enquiries to the salon owner when human intervention is required.

---

## Technologies & Integrations

### Core Platforms

| Technology | Purpose |
|---|---|
| n8n | Workflow automation and orchestration |
| WhatsApp Business Platform | Client communication interface |
| Meta for Developers | Application registration and integration management |
| Meta Graph API | WhatsApp API communication and messaging operations |
| Google Gemini | AI-powered text classification, image recognition, and processing |
| Anthropic Claude | AI agent reasoning and conversational processing |
| JSON | Workflow configuration, data exchange, and message structuring |

### Prerequisites & Technical Requirements

Building, configuring, and maintaining this automation requires familiarity with the following:

- REST APIs and HTTP requests.
- API authentication and credential management.
- Webhooks and event-driven architecture.
- JSON data structures and manipulation.
- Meta for Developers application configuration.
- Meta Graph API integration.
- WhatsApp Business Platform configuration.
- n8n workflow development, expressions, nodes, and sub-workflows.
- AI model integration and prompt engineering.
- Google Gemini API integration.
- Anthropic API integration.

### Required API Credentials

| Integration | Required Credentials / Configuration |
|---|---|
| Meta / WhatsApp | Access Token |
| WhatsApp Business | Phone Number ID |
| WhatsApp Business | WhatsApp Business Account ID |
| Meta Developer Application | App ID and App Secret |
| WhatsApp Webhooks | Callback URL and Verify Token |
| Google Gemini | API Key |
| Anthropic Claude | API Key |

All API credentials, access tokens, application secrets, and webhook verification tokens must be securely configured within n8n and must not be committed to version control.

---

## Workflow Architecture

The automation uses WhatsApp as the primary communication channel between clients and the salon's AI assistant.

Incoming messages are received through a WhatsApp webhook and processed within n8n. The workflow extracts and structures the incoming message data before classifying and routing it to the appropriate processing pipeline.

The system separates incoming messages into dedicated processing workflows:

- **Image Processing Workflow:** Handles image-based enquiries, image analysis, and hairstyle recognition.
- **Text Processing Workflow:** Handles text-based client requests, enquiry classification, AI-assisted responses, and booking-related conversational interactions.

AI models are integrated into the processing pipelines to interpret client requests and generate contextual responses.

The system is designed to evolve into a fully automated appointment management solution, incorporating calendar availability checking, booking creation, cancellation, modification, conversational memory, and human handover.

---

## Current Development Status

| Component | Status |
|---|---|
| WhatsApp webhook integration | Implemented |
| Incoming message processing | Implemented |
| Message data extraction and structuring | Implemented |
| Message classification and routing | In development |
| Image processing workflow | Functional |
| Hairstyle recognition | Functional |
| Image analysis | Functional |
| Text classification | In development |
| AI conversational agent | In development |
| Conversational memory | Planned |
| Calendar integration | Planned |
| Appointment availability checking | Planned |
| Automated booking creation | Planned |
| Appointment cancellation | Planned |
| Appointment modification | Planned |
| Human handover | Planned |

---

## Future Improvements

- Implement persistent conversational memory.
- Integrate salon appointment calendars.
- Automate availability checking.
- Implement appointment creation and confirmation.
- Implement appointment cancellation and modification.
- Improve AI intent classification.
- Introduce human handover for complex client requests.
- Implement error handling and workflow monitoring.
- Improve conversation context retention.
- Implement validation to prevent conflicting bookings.
- Introduce logging and analytics for workflow performance.

---

## Security Considerations

- Store API credentials securely within n8n.
- Never expose access tokens, API keys, or application secrets in committed files.
- Avoid committing sensitive webhook URLs or verification tokens.
- Validate incoming webhook requests.
- Apply appropriate access control to workflow configurations.
- Protect client information and appointment data.
- Ensure AI workflows only receive information required to process a client's request.

---

## Repository Structure

Workflow exports are maintained in JSON format to support version control, documentation, backup, and workflow portability.

The repository may contain the main workflow alongside independently maintained sub-workflows for specific processing responsibilities, including image analysis and text-based AI processing.

---

## Project Status

This project is actively under development. Current work focuses on implementing and refining WhatsApp message processing, AI-based classification, image recognition, and conversational interaction before integrating the complete appointment booking lifecycle.