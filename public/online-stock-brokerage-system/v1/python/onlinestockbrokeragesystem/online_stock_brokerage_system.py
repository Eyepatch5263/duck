class OnlineStockBrokerageSystem:
    def status(self) -> str:
        return "READY"

    def execute(self, command: str, *args: str) -> str:
        raise NotImplementedError("Implement execute()")
