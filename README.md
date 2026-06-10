# PreceptorVerify

## AI-Powered Medical License Verification Platform

PreceptorVerify is a full-stack, AI-powered medical license verification platform designed to centralize provider license searches across U.S. state licensing boards.

Instead of manually checking separate state board websites, PreceptorVerify aims to provide one unified system for searching, verifying, monitoring, and reporting medical professional license data.

> Built as a data engineering, backend engineering, and AI portfolio project.

---

## What Problem Does This Solve?

Healthcare programs, nursing schools, hospitals, and credentialing teams often need to verify medical licenses across many different state board websites.

That process is usually:

- Manual
- Repetitive
- Time-consuming
- Spread across many state systems
- Difficult to audit
- Hard to scale for bulk verification

PreceptorVerify is designed to solve this by creating a centralized verification platform with automated data ingestion, normalized license records, AI-assisted search, and compliance-ready reporting.

---

## Core Features

- Unified license search by provider name, license number, state, profession, status, and expiration date
- FastAPI backend with modular REST API architecture
- PostgreSQL database design for providers, licenses, state boards, scrape logs, reports, and alerts
- Async SQLAlchemy database foundation
- Automated web scraping architecture for state licensing board data
- Health check endpoint for service monitoring
- Centralized backend configuration using environment-based settings
- Planned AI-powered natural language search using RAG and vector search
- Planned semantic provider deduplication using embeddings and pgvector
- Planned bulk CSV verification and PDF audit reports
- Planned data pipeline orchestration, validation, and observability layers

---

## Tech Stack

### Backend

- Python
- FastAPI
- Uvicorn
- SQLAlchemy Async ORM
- Alembic
- Pydantic Settings

### Database

- PostgreSQL
- asyncpg
- pgvector planned for semantic search and deduplication

### Data Engineering

- Playwright
- BeautifulSoup
- httpx
- Celery
- Redis
- Apache Airflow
- dbt
- Great Expectations

### AI and Search

- Claude API
- RAG
- Embeddings
- Vector search
- Semantic matching
- Provider deduplication

### Future Big Data / Analytics Layer

- Apache Spark
- Trino
- Delta Lake or Apache Iceberg
- DataHub
- Snowflake or BigQuery

### DevOps

- Git
- GitHub
- Docker
- GitHub Actions
- CI/CD planned

---

## Current Build Status

### Completed

- Initialized full-stack project structure
- Set up FastAPI backend
- Added modular API route structure
- Added root API endpoint
- Added health check endpoint
- Added centralized configuration layer
- Added async SQLAlchemy database foundation
- Added Git/GitHub version control workflow
- Added technology roadmap for future data engineering and AI layers

### In Progress

- PostgreSQL schema design
- Database models for providers and licenses
- Alembic migrations
- License search API endpoints
- Seed data for MVP testing

### Planned

- State board scraping pipeline
- Celery and Redis background jobs
- Bulk CSV license verification
- AI-powered natural language search
- RAG assistant over license records
- PDF verification reports
- Expiration alerts
- Data quality checks with Great Expectations
- Pipeline orchestration with Airflow
- Metadata and lineage tracking with DataHub

---

## Project Architecture

```text
PreceptorVerify
│
├── frontend/
│   └── React interface for search, filters, rosters, reports, and dashboards
│
├── backend/
│   └── FastAPI service for API routes, database access, scrapers, and AI logic
│
├── docs/
│   └── Architecture notes, technology roadmap, and project documentation
│
└── database/
    └── PostgreSQL schema for providers, licenses, boards, logs, and reports


User / Frontend
      ↓
FastAPI REST API
      ↓
Service Layer
      ↓
PostgreSQL Database
      ↓
License Records / Scrape Logs / Reports

---------------------------------
Future Architect

State Board Websites
      ↓
Scrapers / APIs / OCR
      ↓
Celery + Redis Jobs
      ↓
Normalization Layer
      ↓
PostgreSQL
      ↓
FastAPI Search API
      ↓
React Frontend + AI Assistant
