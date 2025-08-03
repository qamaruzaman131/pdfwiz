# Overview

This is a comprehensive PDF management and editing application built with traditional web technologies as requested by the user. The application allows users to upload PDF files, edit them with advanced annotation tools, convert between formats, merge/split documents, and manage their document library. It features a Python Flask backend with SQLAlchemy ORM, HTML templates with Bootstrap styling, vanilla JavaScript for interactivity, and uses Flask-Login for user authentication.

# User Preferences

- Preferred communication style: Simple, everyday language
- Technology stack: HTML, CSS, Python, and JavaScript (no TypeScript or React)
- Advanced PDF tools with comprehensive functionality
- Professional UI with modern design

# System Architecture

## Backend Architecture

The server-side application is built with Python Flask and follows these architectural patterns:

- **Framework**: Flask web framework with Jinja2 templating
- **Database**: SQLAlchemy ORM with PostgreSQL for data persistence
- **Authentication**: Flask-Login for session-based user authentication
- **File Handling**: Werkzeug for secure file uploads with validation
- **PDF Processing**: PyMuPDF (fitz) for PDF manipulation and analysis
- **Forms**: WTForms with Flask-WTF for form handling and CSRF protection

Key Flask routes:
- Landing page and authentication routes
- Dashboard with file statistics and recent activity
- File upload, management, and download functionality
- PDF editor with annotation capabilities
- Conversion, merge, split, and compression tools
- RESTful API endpoints for AJAX operations

## Frontend Architecture

The client-side uses traditional web technologies with modern styling:

- **HTML Templates**: Jinja2 templates with template inheritance
- **CSS Framework**: Bootstrap 5 with custom CSS for enhanced styling
- **JavaScript**: Vanilla JavaScript for interactivity and AJAX operations
- **PDF Rendering**: PDF.js for client-side PDF viewing and manipulation
- **Icons**: Font Awesome for consistent iconography
- **Responsive Design**: Mobile-first approach with Bootstrap grid system

Page structure:
- Landing page with feature showcase and pricing
- User authentication (login/register) with form validation
- Dashboard with statistics, quick actions, and recent files
- File management with grid/list views and bulk operations
- Advanced PDF editor with annotation tools and real-time editing

## Database Architecture

The application uses PostgreSQL with SQLAlchemy ORM:

- **Models**: User, PDFFile, ProcessingTask, and Annotation models
- **Relationships**: Foreign key relationships between entities
- **Security**: Password hashing with Werkzeug security
- **File Metadata**: Storage of PDF properties and thumbnails

Key database entities:
- Users: Authentication and profile data
- PDFFile: Document metadata, file paths, and properties
- ProcessingTask: Background job tracking for conversions
- Annotation: PDF markup data with position and styling

## File Storage Strategy

Local file storage with organized structure:
- Uploads directory for PDF files with UUID naming
- Thumbnails subdirectory for PDF preview images
- File validation for PDF format and size limits (50MB)
- Metadata extraction using PyMuPDF

# PDF Processing Capabilities

## Core Features
- **File Upload**: Multi-file upload with drag-and-drop support
- **PDF Editing**: Advanced annotation tools (text, highlights, notes, signatures)
- **Format Conversion**: PDF to Word, Excel, images, HTML, plain text
- **Document Operations**: Merge multiple PDFs, split by pages/bookmarks
- **Compression**: Intelligent file size reduction with quality preservation
- **Security**: Password protection and digital signatures

## Advanced Tools
- **Annotation System**: Text, highlights, notes, shapes, and digital signatures
- **Drawing Tools**: Freehand drawing, geometric shapes, and stamps
- **Page Management**: Navigation, zoom controls, and page manipulation
- **Real-time Editing**: Live preview with annotation positioning
- **Batch Processing**: Multiple file operations and bulk actions

# External Dependencies

## Python Libraries
- **Flask**: Web framework and application server
- **SQLAlchemy**: Database ORM and query builder
- **Flask-Login**: User session management
- **Flask-WTF**: Form handling and CSRF protection
- **PyMuPDF**: PDF processing and manipulation
- **Pillow**: Image processing for thumbnails
- **ReportLab**: PDF generation capabilities
- **Werkzeug**: Security utilities and file handling

## Frontend Libraries
- **Bootstrap 5**: CSS framework and components
- **Font Awesome**: Icon library
- **PDF.js**: Client-side PDF rendering
- **Chart.js**: Data visualization for dashboard

## Development Tools
- **Flask Development Server**: Local development environment
- **SQLAlchemy Migrations**: Database schema management
- **Gunicorn**: Production WSGI server
- **Python Virtual Environment**: Dependency isolation

The application is designed as a traditional web application with server-side rendering and progressive enhancement through JavaScript, providing a professional PDF management solution without modern framework complexity.