from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.core.database import get_db
from backend.services.discovery_service import DiscoveryService
from backend.models.problem import ProblemDiscovery, WorkflowAnalysis, SolutionArchitecture
from backend.schemas.problem import ProblemResponse, WorkflowAnalysisResponse, SolutionArchitectureResponse

router = APIRouter(prefix="/discovery", tags=["Discovery & Architecture"])

@router.get("/problem", response_model=ProblemResponse)
def get_problem_discovery(db: Session = Depends(get_db)):
    """Returns the flagship customer problem discovery and requirements (Module 1)."""
    return DiscoveryService.initialize_flagship_discovery(db)

@router.get("/workflow-analysis", response_model=WorkflowAnalysisResponse)
def get_workflow_analysis(db: Session = Depends(get_db)):
    """Returns AS-IS and TO-BE business workflow analysis with bottlenecks (Module 2)."""
    DiscoveryService.initialize_flagship_discovery(db)
    analysis = db.query(WorkflowAnalysis).first()
    return analysis

@router.get("/solution-architecture", response_model=SolutionArchitectureResponse)
def get_solution_architecture(db: Session = Depends(get_db)):
    """Returns 3 architecture candidate options, trade-offs, and technical specs (Module 3)."""
    DiscoveryService.initialize_flagship_discovery(db)
    arch = db.query(SolutionArchitecture).first()
    return arch
