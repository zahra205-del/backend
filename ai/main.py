from time import perf_counter
from typing import List, Optional

from fastapi import FastAPI
from pydantic import BaseModel, Field

from face_logic import FaceEngine


class HealthResponse(BaseModel):
    status: str
    provider: str
    mode: str
    allow_fallback: bool


class ExtractRequest(BaseModel):
    probe_image: str = Field(..., min_length=40)


class ExtractResponse(BaseModel):
    embedding: Optional[List[float]]
    provider: str
    latency_ms: int
    error: Optional[str]


class VerifyCandidate(BaseModel):
    user_id: int
    embedding: List[float]


class VerifyRequest(BaseModel):
    probe_image: str = Field(..., min_length=40)
    candidates: List[VerifyCandidate]
    threshold: float = 0.6
    request_id: Optional[str] = None


class VerifyResponse(BaseModel):
    matched: bool
    user_id: Optional[int]
    score: Optional[float]
    threshold: float
    provider: str
    request_id: Optional[str]
    candidates_evaluated: int
    latency_ms: int
    error: Optional[str]


app = FastAPI(title="Face AI Service", version="1.0.0")
engine = FaceEngine()


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(**engine.health())


@app.post("/extract", response_model=ExtractResponse)
def extract(request: ExtractRequest) -> ExtractResponse:
    start = perf_counter()
    result = engine.extract_embedding(request.probe_image)

    if result.get("latency_ms") is None:
        result["latency_ms"] = int((perf_counter() - start) * 1000)

    return ExtractResponse(**result)


@app.post("/verify", response_model=VerifyResponse)
def verify(request: VerifyRequest) -> VerifyResponse:
    start = perf_counter()

    result = engine.verify(
        probe_image=request.probe_image,
        candidates=[candidate.model_dump() for candidate in request.candidates],
        threshold=request.threshold,
        request_id=request.request_id,
    )

    if result.get("latency_ms") is None:
        result["latency_ms"] = int((perf_counter() - start) * 1000)

    return VerifyResponse(**result)
