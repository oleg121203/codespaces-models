package main

import (
	"fmt"
	
	"github.com/qdrant/go-client/qdrant"
)

func main() {
	fmt.Println("Testing qdrant import")
	fmt.Printf("Type: %T\n", qdrant.Distance_Cosine)
}
