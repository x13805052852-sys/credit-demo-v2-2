"""Shared SQLite persistence; per-record indexed data with source snapshots."""
from workflow import db, load, save, LOCK
import data_hub

class StateStore:
    mode = 'sqlite'

    def get(self):
        with LOCK, db() as con:
            return data_hub.sync(con)['state']

    def put(self, value):
        with LOCK, db() as con:
            return data_hub.put_state(con, value)
