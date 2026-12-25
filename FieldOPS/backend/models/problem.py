import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, Text, DateTime, JSON, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from backend.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class ProblemDiscovery(Base):
    __tablename__ = "problem_discoveries"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    title = Column(String(255), nullable=False)
    business_unit = Column(String(100), nullable=False)
    summary = Column(Text, nullable=False)
    users_affected = Column(String(255), nullable=False)
    business_impact = Column(Text, nullable=False)
    annual_operational_cost = Column(Float, default=320000.0)
    current_turnaround_hours = Column(Float, default=48.0)
    manual_error_rate = Column(Float, default=0.038) # 3.8%
    target_sla_minutes = Column(Float, default=3.0)
    target_accuracy = Column(Float, default=0.98) # 98%
    constraints = Column(JSON, default=list)
    success_criteria = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class WorkflowAnalysis(Base):
    __tablename__ = "workflow_analyses"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    problem_id = Column(String(36), ForeignKey("problem_discoveries.id"), nullable=False)
    as_is_workflow = Column(JSON, nullable=False) # list of nodes/steps
    to_be_workflow = Column(JSON, nullable=False) # list of nodes/steps
    bottlenecks = Column(JSON, default=list)
    failure_points = Column(JSON, default=list)
    manual_touchpoints = Column(Integer, default=5)
    automated_touchpoints = Column(Integer, default=7)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class SolutionArchitecture(Base):
    __tablename__ = "solution_architectures"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    problem_id = Column(String(36), ForeignKey("problem_discoveries.id"), nullable=False)
    title = Column(String(255), nullable=False)
    architecture_options = Column(JSON, nullable=False) # 3 architectural candidates
    selected_option = Column(String(100), nullable=False)
    components = Column(JSON, nullable=False)
    tradeoffs = Column(JSON, nullable=False)
    data_stores = Column(JSON, nullable=False)
    deployment_spec = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
