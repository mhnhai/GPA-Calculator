"""Fixtures pytest: SQLite in-memory, không đụng DB thật / seed."""

from __future__ import annotations

import os

# Phải set trước khi import app.* (Settings / engine đọc env lúc import)
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "pytest-secret-key-not-for-production"
os.environ["RESEND_API_KEY"] = ""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import get_password_hash
from app.db.base import Base
from app.db.session import get_db
from app.models.user import User
from app.routers import announcements, auth, curriculum, goals, majors, transcripts

SQLALCHEMY_DATABASE_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def create_test_app() -> FastAPI:
    app = FastAPI()
    app.include_router(auth.router)
    app.include_router(curriculum.router)
    app.include_router(majors.router)
    app.include_router(transcripts.router)
    app.include_router(goals.router)
    app.include_router(announcements.router)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return app


@pytest.fixture()
def db():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db):
    app = create_test_app()
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def test_user(db) -> User:
    user = User(
        email="student@example.com",
        username="student",
        full_name="Test Student",
        hashed_password=get_password_hash("password123"),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
