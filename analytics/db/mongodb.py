from pymongo import MongoClient
from config import MONGO_URI, DB_NAME, DW_DB_NAME

_client = None


def get_client():
    global _client
    if _client is None:
        _client = MongoClient(MONGO_URI)
    return _client


def get_db():
    return get_client()[DB_NAME]


def get_dw_db():
    return get_client()[DW_DB_NAME]