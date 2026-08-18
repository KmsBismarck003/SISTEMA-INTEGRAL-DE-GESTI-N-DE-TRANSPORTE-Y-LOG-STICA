import pymongo
from bson import ObjectId
from datetime import datetime
from typing import List, Optional, Dict, Any
from db.mongodb import get_db
from routing.domain.models import OptimizationRecommendation, OptimizationAlternative
from routing.persistence.demo_data import DEMO_NODES, DEMO_EDGES

class RoutingRepository:
    def __init__(self):
        try:
            self.db = get_db()
        except Exception:
            self.db = None

    def _is_connected(self) -> bool:
        return self.db is not None

    def get_all_db_routes(self) -> List[Dict[str, Any]]:
        if not self._is_connected():
            return []
        try:
            return list(self.db["routes"].find({"active": True}))
        except Exception as e:
            print(f"Error fetching routes from MongoDB: {e}")
            return []

    def get_all_db_deliveries(self) -> List[Dict[str, Any]]:
        if not self._is_connected():
            return []
        try:
            # Fetch delivered trips for historical ML estimation
            return list(self.db["deliveries"].find({"status": "ENTREGADO"}))
        except Exception as e:
            print(f"Error fetching deliveries from MongoDB: {e}")
            return []

    def save_recommendation(self, rec: OptimizationRecommendation) -> str:
        if not self._is_connected():
            # In-memory/mock ID if DB is not available
            import uuid
            rec.id = str(uuid.uuid4())
            return rec.id
            
        try:
            doc = rec.model_dump()
            if "id" in doc:
                del doc["id"]
            
            # Convert datetime objects to bson compatible
            doc["calculatedAt"] = datetime.utcnow()
            for alt in doc.get("alternatives", []):
                if isinstance(alt.get("calculatedAt"), str):
                    alt["calculatedAt"] = datetime.fromisoformat(alt["calculatedAt"])
            
            result = self.db["dijkstra_recommendations"].insert_one(doc)
            rec.id = str(result.inserted_id)
            return rec.id
        except Exception as e:
            print(f"Error saving recommendation to MongoDB: {e}")
            import uuid
            rec.id = str(uuid.uuid4())
            return rec.id

    def update_recommendation(self, rec_id: str, updates: Dict[str, Any]) -> bool:
        if not self._is_connected():
            return True
        try:
            # Try parsing ObjectId, fallback to string matching
            query = {}
            try:
                query["_id"] = ObjectId(rec_id)
            except Exception:
                query["_id"] = rec_id
                
            # If not found with ObjectId, try string
            doc = self.db["dijkstra_recommendations"].find_one(query)
            if not doc and isinstance(query["_id"], ObjectId):
                query["_id"] = rec_id
                
            self.db["dijkstra_recommendations"].update_one(query, {"$set": updates})
            return True
        except Exception as e:
            print(f"Error updating recommendation in MongoDB: {e}")
            return False

    def get_recommendation(self, rec_id: str) -> Optional[OptimizationRecommendation]:
        if not self._is_connected():
            return None
        try:
            query = {}
            try:
                query["_id"] = ObjectId(rec_id)
            except Exception:
                query["_id"] = rec_id
                
            doc = self.db["dijkstra_recommendations"].find_one(query)
            if not doc and isinstance(query["_id"], ObjectId):
                doc = self.db["dijkstra_recommendations"].find_one({"_id": rec_id})
                
            if not doc:
                return None
                
            doc["id"] = str(doc["_id"])
            del doc["_id"]
            return OptimizationRecommendation(**doc)
        except Exception as e:
            print(f"Error getting recommendation from MongoDB: {e}")
            return None

    def get_all_recommendations(self) -> List[OptimizationRecommendation]:
        if not self._is_connected():
            return []
        try:
            docs = list(self.db["dijkstra_recommendations"].find().sort("calculatedAt", pymongo.DESCENDING))
            results = []
            for doc in docs:
                doc["id"] = str(doc["_id"])
                del doc["_id"]
                try:
                    results.append(OptimizationRecommendation(**doc))
                except Exception as ex:
                    print(f"Error parsing recommendation document: {ex}")
            return results
        except Exception as e:
            print(f"Error getting all recommendations: {e}")
            return []
