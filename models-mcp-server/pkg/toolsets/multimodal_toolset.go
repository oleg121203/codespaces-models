package toolsets

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/mark3labs/mcp-go/mcp"
	"github.com/mark3labs/mcp-go/server"
	"github.com/oleg121203/models-mcp-server/pkg/models"
)

// MultimodalToolset provides MCP tools for multimodal AI capabilities
type MultimodalToolset struct {
	name         string
	description  string
	modelManager *models.ModelManager
}

// NewMultimodalToolset creates a new multimodal toolset
func NewMultimodalToolset(mm *models.ModelManager) *MultimodalToolset {
	return &MultimodalToolset{
		name:         "multimodal",
		description:  "Multimodal AI capabilities for image, audio, and video processing",
		modelManager: mm,
	}
}

// Name returns the toolset name
func (mt *MultimodalToolset) Name() string {
	return mt.name
}

// Description returns the toolset description
func (mt *MultimodalToolset) Description() string {
	return mt.description
}

// Tools returns all available tools
func (mt *MultimodalToolset) Tools() []server.ServerTool {
	return []server.ServerTool{
		mt.ProcessImageTool(),
		mt.GenerateImageDescriptionTool(),
		mt.ExtractTextFromImageTool(),
		mt.AnalyzeImageContentTool(),
		mt.CompareImagesTool(),
		mt.ImageToCodeTool(),
		mt.GenerateAltTextTool(),
		mt.TranscribeAudioTool(),
		mt.AnalyzeVideoTool(),
		mt.ProcessDocumentTool(),
	}
}

// ProcessImageTool processes and analyzes images
func (mt *MultimodalToolset) ProcessImageTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"image": {"type": "string", "description": "Base64 encoded image or image URL"},
			"task": {
				"type": "string",
				"description": "Task: describe, extract_text, detect_objects, analyze_scene, generate_alt_text, code_from_image"
			},
			"model": {"type": "string", "description": "Specific vision model to use (auto-selects if not provided)"},
			"detail_level": {"type": "string", "description": "Detail level: low, medium, high"},
			"parameters": {
				"type": "object",
				"properties": {
					"max_tokens": {"type": "number", "description": "Maximum tokens in response"},
					"language": {"type": "string", "description": "Language for text extraction"}
				}
			}
		},
		"required": ["image", "task"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("process_image", "Process and analyze images with AI models", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		imageParam, _ := request.Params.Arguments["image"]
		taskParam, _ := request.Params.Arguments["task"]
		modelParam, _ := request.Params.Arguments["model"]
		detailParam, _ := request.Params.Arguments["detail_level"]
		parametersParam, _ := request.Params.Arguments["parameters"]

		image, ok := imageParam.(string)
		if !ok {
			return mcp.NewToolResultError("image must be a string"), nil
		}

		task, ok := taskParam.(string)
		if !ok {
			return mcp.NewToolResultError("task must be a string"), nil
		}

		// Select model
		selectedModel := "gpt-4o-mini" // Default vision model
		if modelStr, ok := modelParam.(string); ok && modelStr != "" {
			selectedModel = modelStr
		}

		// Create prompt based on task
		prompt := mt.createImageAnalysisPrompt(task, detailParam)

		// Prepare inference request
		inferenceReq := models.InferenceRequest{
			Model: selectedModel,
			Messages: []models.Message{
				{
					Role:    "user",
					Content: prompt,
					Images:  []string{mt.processImageInput(image)},
				},
			},
		}

		// Set parameters
		if paramsMap, ok := parametersParam.(map[string]interface{}); ok {
			inferenceReq.Parameters = paramsMap
		}

		// Perform inference
		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		// Format response based on task
		result := mt.formatImageAnalysisResult(task, response, image)

		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// GenerateImageDescriptionTool generates detailed image descriptions
func (mt *MultimodalToolset) GenerateImageDescriptionTool() server.ServerTool {
	tool := mcp.NewTool("generate_image_description",
		mcp.WithDescription("Generate detailed descriptions of images"),
		mcp.WithString("image", mcp.Required(), mcp.Description("Base64 encoded image")),
		mcp.WithString("style", mcp.Description("Description style: detailed, concise, creative, technical")),
		mcp.WithString("perspective", mcp.Description("Perspective: objective, artistic, accessibility")),
		mcp.WithString("focus_areas", mcp.Description("Specific areas to focus on (comma-separated)")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		imageParam, _ := request.Params.Arguments["image"]
		styleParam, _ := request.Params.Arguments["style"]
		perspectiveParam, _ := request.Params.Arguments["perspective"]
		focusParam, _ := request.Params.Arguments["focus_areas"]

		image, ok := imageParam.(string)
		if !ok {
			return mcp.NewToolResultError("image must be a string"), nil
		}

		style := "detailed"
		if styleStr, ok := styleParam.(string); ok {
			style = styleStr
		}

		perspective := "objective"
		if perspectiveStr, ok := perspectiveParam.(string); ok {
			perspective = perspectiveStr
		}

		var focusAreas []string
		if focusSlice, ok := focusParam.([]interface{}); ok {
			for _, area := range focusSlice {
				if areaStr, ok := area.(string); ok {
					focusAreas = append(focusAreas, areaStr)
				}
			}
		}

		prompt := mt.createDescriptionPrompt(style, perspective, focusAreas)

		inferenceReq := models.InferenceRequest{
			Model: "gpt-4o",
			Messages: []models.Message{
				{
					Role:    "user",
					Content: prompt,
					Images:  []string{mt.processImageInput(image)},
				},
			},
			Parameters: map[string]interface{}{
				"max_tokens": 500,
			},
		}

		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		result := map[string]interface{}{
			"description": response.Content,
			"style":       style,
			"perspective": perspective,
			"focus_areas": focusAreas,
			"model_used":  response.Model,
			"tokens_used": response.Usage.TotalTokens,
		}

		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// ExtractTextFromImageTool extracts text from images (OCR)
func (mt *MultimodalToolset) ExtractTextFromImageTool() server.ServerTool {
	tool := mcp.NewTool("extract_text_from_image",
		mcp.WithDescription("Extract text from images using OCR capabilities"),
		mcp.WithString("image", mcp.Required(), mcp.Description("Base64 encoded image")),
		mcp.WithString("language", mcp.Description("Expected language of text")),
		mcp.WithBoolean("preserve_formatting", mcp.Description("Preserve original formatting")),
		mcp.WithString("output_format", mcp.Description("Output format: plain, markdown, structured")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		imageParam, _ := request.Params.Arguments["image"]
		languageParam, _ := request.Params.Arguments["language"]
		formattingParam, _ := request.Params.Arguments["preserve_formatting"]
		formatParam, _ := request.Params.Arguments["output_format"]

		image, ok := imageParam.(string)
		if !ok {
			return mcp.NewToolResultError("image must be a string"), nil
		}

		language := "auto-detect"
		if langStr, ok := languageParam.(string); ok {
			language = langStr
		}

		preserveFormatting := true
		if formatBool, ok := formattingParam.(bool); ok {
			preserveFormatting = formatBool
		}

		outputFormat := "plain"
		if formatStr, ok := formatParam.(string); ok {
			outputFormat = formatStr
		}

		prompt := mt.createOCRPrompt(language, preserveFormatting, outputFormat)

		inferenceReq := models.InferenceRequest{
			Model: "gpt-4o",
			Messages: []models.Message{
				{
					Role:    "user",
					Content: prompt,
					Images:  []string{mt.processImageInput(image)},
				},
			},
		}

		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		result := map[string]interface{}{
			"extracted_text":     response.Content,
			"language":           language,
			"preserve_formatting": preserveFormatting,
			"output_format":      outputFormat,
			"confidence":         mt.estimateOCRConfidence(response.Content),
		}

		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// AnalyzeImageContentTool analyzes image content for various purposes
func (mt *MultimodalToolset) AnalyzeImageContentTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"image": {
				"type": "string",
				"description": "Base64 encoded image"
			},
			"analysis_types": {
				"type": "array",
				"description": "Types: objects, people, emotions, colors, composition, safety, brand_detection",
				"items": {"type": "string"}
			},
			"include_confidence": {
				"type": "boolean",
				"description": "Include confidence scores"
			},
			"include_coordinates": {
				"type": "boolean",
				"description": "Include object coordinates"
			}
		},
		"required": ["image", "analysis_types"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("analyze_image_content", "Analyze image content for objects, people, scenes, emotions, etc.", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		imageParam, _ := request.Params.Arguments["image"]
		typesParam, _ := request.Params.Arguments["analysis_types"]
		confidenceParam, _ := request.Params.Arguments["include_confidence"]
		coordinatesParam, _ := request.Params.Arguments["include_coordinates"]

		image, ok := imageParam.(string)
		if !ok {
			return mcp.NewToolResultError("image must be a string"), nil
		}

		var analysisTypes []string
		if typesSlice, ok := typesParam.([]interface{}); ok {
			for _, typeInterface := range typesSlice {
				if typeStr, ok := typeInterface.(string); ok {
					analysisTypes = append(analysisTypes, typeStr)
				}
			}
		}

		includeConfidence := false
		if confBool, ok := confidenceParam.(bool); ok {
			includeConfidence = confBool
		}

		includeCoordinates := false
		if coordBool, ok := coordinatesParam.(bool); ok {
			includeCoordinates = coordBool
		}

		prompt := mt.createContentAnalysisPrompt(analysisTypes, includeConfidence, includeCoordinates)

		inferenceReq := models.InferenceRequest{
			Model: "gpt-4o",
			Messages: []models.Message{
				{
					Role:    "user",
					Content: prompt,
					Images:  []string{mt.processImageInput(image)},
				},
			},
		}

		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		result := mt.parseContentAnalysisResponse(response.Content, analysisTypes)

		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// CompareImagesTool compares multiple images
func (mt *MultimodalToolset) CompareImagesTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"images": {
				"type": "array",
				"description": "Array of base64 encoded images",
				"items": {"type": "string"}
			},
			"comparison_type": {
				"type": "string",
				"description": "Type: similarity, differences, changes, quality, style"
			},
			"output_format": {
				"type": "string",
				"description": "Output format: summary, detailed, structured"
			}
		},
		"required": ["images", "comparison_type"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("compare_images", "Compare multiple images for similarities, differences, or changes", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		imagesParam, _ := request.Params.Arguments["images"]
		typeParam, _ := request.Params.Arguments["comparison_type"]
		formatParam, _ := request.Params.Arguments["output_format"]

		var images []string
		if imagesSlice, ok := imagesParam.([]interface{}); ok {
			for _, imgInterface := range imagesSlice {
				if imgStr, ok := imgInterface.(string); ok {
					images = append(images, mt.processImageInput(imgStr))
				}
			}
		}

		if len(images) < 2 {
			return mcp.NewToolResultError("at least 2 images are required"), nil
		}

		comparisonType, ok := typeParam.(string)
		if !ok {
			return mcp.NewToolResultError("comparison_type must be a string"), nil
		}

		outputFormat := "summary"
		if formatStr, ok := formatParam.(string); ok {
			outputFormat = formatStr
		}

		prompt := mt.createImageComparisonPrompt(comparisonType, outputFormat, len(images))

		// Create message with multiple images
		message := models.Message{
			Role:    "user",
			Content: prompt,
			Images:  images,
		}

		inferenceReq := models.InferenceRequest{
			Model:    "gpt-4o",
			Messages: []models.Message{message},
		}

		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		result := map[string]interface{}{
			"comparison_result":   response.Content,
			"comparison_type":     comparisonType,
			"images_compared":     len(images),
			"output_format":       outputFormat,
		}

		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// ImageToCodeTool generates code from UI screenshots or diagrams
func (mt *MultimodalToolset) ImageToCodeTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"image": {
				"type": "string",
				"description": "Base64 encoded image"
			},
			"code_type": {
				"type": "string",
				"description": "Type: html_css, react, vue, flutter, diagram_to_code"
			},
			"framework": {
				"type": "string",
				"description": "Specific framework or library"
			},
			"requirements": {
				"type": "array",
				"description": "Additional requirements or constraints",
				"items": {"type": "string"}
			},
			"include_comments": {
				"type": "boolean",
				"description": "Include explanatory comments"
			}
		},
		"required": ["image", "code_type"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("image_to_code", "Generate code from UI screenshots, wireframes, or diagrams", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		imageParam, _ := request.Params.Arguments["image"]
		codeTypeParam, _ := request.Params.Arguments["code_type"]
		frameworkParam, _ := request.Params.Arguments["framework"]
		requirementsParam, _ := request.Params.Arguments["requirements"]
		commentsParam, _ := request.Params.Arguments["include_comments"]

		image, ok := imageParam.(string)
		if !ok {
			return mcp.NewToolResultError("image must be a string"), nil
		}

		codeType, ok := codeTypeParam.(string)
		if !ok {
			return mcp.NewToolResultError("code_type must be a string"), nil
		}

		framework := ""
		if frameworkStr, ok := frameworkParam.(string); ok {
			framework = frameworkStr
		}

		var requirements []string
		if reqSlice, ok := requirementsParam.([]interface{}); ok {
			for _, req := range reqSlice {
				if reqStr, ok := req.(string); ok {
					requirements = append(requirements, reqStr)
				}
			}
		}

		includeComments := true
		if commentsBool, ok := commentsParam.(bool); ok {
			includeComments = commentsBool
		}

		prompt := mt.createCodeGenerationPrompt(codeType, framework, requirements, includeComments)

		inferenceReq := models.InferenceRequest{
			Model: "gpt-4o",
			Messages: []models.Message{
				{
					Role:    "user",
					Content: prompt,
					Images:  []string{mt.processImageInput(image)},
				},
			},
			Parameters: map[string]interface{}{
				"max_tokens": 2000,
			},
		}

		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		result := map[string]interface{}{
			"generated_code":    response.Content,
			"code_type":         codeType,
			"framework":         framework,
			"requirements":      requirements,
			"include_comments":  includeComments,
		}

		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// GenerateAltTextTool generates accessibility alt text
func (mt *MultimodalToolset) GenerateAltTextTool() server.ServerTool {
	tool := mcp.NewTool("generate_alt_text",
		mcp.WithDescription("Generate accessibility alt text for images"),
		mcp.WithString("image", mcp.Required(), mcp.Description("Base64 encoded image")),
		mcp.WithString("context", mcp.Description("Context where image will be used")),
		mcp.WithString("length", mcp.Description("Length: short, medium, long")),
		mcp.WithBoolean("include_mood", mcp.Description("Include mood/atmosphere description")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		imageParam, _ := request.Params.Arguments["image"]
		contextParam, _ := request.Params.Arguments["context"]
		lengthParam, _ := request.Params.Arguments["length"]
		moodParam, _ := request.Params.Arguments["include_mood"]

		image, ok := imageParam.(string)
		if !ok {
			return mcp.NewToolResultError("image must be a string"), nil
		}

		context := ""
		if contextStr, ok := contextParam.(string); ok {
			context = contextStr
		}

		length := "medium"
		if lengthStr, ok := lengthParam.(string); ok {
			length = lengthStr
		}

		includeMood := false
		if moodBool, ok := moodParam.(bool); ok {
			includeMood = moodBool
		}

		prompt := mt.createAltTextPrompt(context, length, includeMood)

		inferenceReq := models.InferenceRequest{
			Model: "gpt-4o-mini",
			Messages: []models.Message{
				{
					Role:    "user",
					Content: prompt,
					Images:  []string{mt.processImageInput(image)},
				},
			},
		}

		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		result := map[string]interface{}{
			"alt_text":     response.Content,
			"context":      context,
			"length":       length,
			"include_mood": includeMood,
		}

		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// TranscribeAudioTool transcribes audio (placeholder for future implementation)
func (mt *MultimodalToolset) TranscribeAudioTool() server.ServerTool {
	tool := mcp.NewTool("transcribe_audio",
		mcp.WithDescription("Transcribe audio files to text"),
		mcp.WithString("audio", mcp.Required(), mcp.Description("Base64 encoded audio or audio URL")),
		mcp.WithString("language", mcp.Description("Expected language")),
		mcp.WithBoolean("include_timestamps", mcp.Description("Include timestamps")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		return mcp.NewToolResultText("Audio transcription not yet implemented"), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// AnalyzeVideoTool analyzes video content (placeholder for future implementation)
func (mt *MultimodalToolset) AnalyzeVideoTool() server.ServerTool {
	tool := mcp.NewTool("analyze_video",
		mcp.WithDescription("Analyze video content and extract key frames"),
		mcp.WithString("video", mcp.Required(), mcp.Description("Base64 encoded video or video URL")),
		mcp.WithString("analysis_type", mcp.Description("Type: summary, objects, actions, scenes")),
		mcp.WithNumber("frame_interval", mcp.Description("Frame sampling interval in seconds")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		return mcp.NewToolResultText("Video analysis not yet implemented"), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// ProcessDocumentTool processes document images
func (mt *MultimodalToolset) ProcessDocumentTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"document": {
				"type": "string",
				"description": "Base64 encoded document image"
			},
			"document_type": {
				"type": "string",
				"description": "Type: invoice, receipt, form, contract, letter"
			},
			"extract_fields": {
				"type": "array",
				"description": "Specific fields to extract",
				"items": {"type": "string"}
			},
			"structure_output": {
				"type": "boolean",
				"description": "Structure the output data"
			}
		},
		"required": ["document"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("process_document", "Process document images (PDFs, scans, photos of documents)", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		documentParam, _ := request.Params.Arguments["document"]
		typeParam, _ := request.Params.Arguments["document_type"]
		fieldsParam, _ := request.Params.Arguments["extract_fields"]
		structureParam, _ := request.Params.Arguments["structure_output"]

		document, ok := documentParam.(string)
		if !ok {
			return mcp.NewToolResultError("document must be a string"), nil
		}

		docType := "general"
		if typeStr, ok := typeParam.(string); ok {
			docType = typeStr
		}

		var extractFields []string
		if fieldsSlice, ok := fieldsParam.([]interface{}); ok {
			for _, field := range fieldsSlice {
				if fieldStr, ok := field.(string); ok {
					extractFields = append(extractFields, fieldStr)
				}
			}
		}

		structureOutput := true
		if structBool, ok := structureParam.(bool); ok {
			structureOutput = structBool
		}

		prompt := mt.createDocumentProcessingPrompt(docType, extractFields, structureOutput)

		inferenceReq := models.InferenceRequest{
			Model: "gpt-4o",
			Messages: []models.Message{
				{
					Role:    "user",
					Content: prompt,
					Images:  []string{mt.processImageInput(document)},
				},
			},
		}

		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		result := map[string]interface{}{
			"extracted_data":   response.Content,
			"document_type":    docType,
			"extract_fields":   extractFields,
			"structure_output": structureOutput,
		}

		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// Helper methods

func (mt *MultimodalToolset) processImageInput(image string) string {
	// If it's already base64, return as is
	if strings.HasPrefix(image, "data:image/") {
		return image
	}
	
	// If it's a URL, would need to fetch and convert to base64
	if strings.HasPrefix(image, "http") {
		// For now, return as is - in production, you'd fetch and convert
		return image
	}
	
	// Assume it's raw base64 and add proper prefix
	if !strings.HasPrefix(image, "data:") {
		return "data:image/jpeg;base64," + image
	}
	
	return image
}

func (mt *MultimodalToolset) createImageAnalysisPrompt(task string, detailLevel interface{}) string {
	detail := "medium"
	if detailStr, ok := detailLevel.(string); ok {
		detail = detailStr
	}

	prompts := map[string]string{
		"describe": fmt.Sprintf("Provide a %s description of this image, including all visible elements, colors, composition, and context.", detail),
		"extract_text": "Extract all visible text from this image. Maintain the original formatting and structure as much as possible.",
		"detect_objects": "Identify and list all objects visible in this image. Include their approximate locations and any relevant details.",
		"analyze_scene": "Analyze this scene in detail. Describe the setting, mood, lighting, and any activities or interactions taking place.",
		"generate_alt_text": "Generate appropriate alt text for this image for accessibility purposes. Be descriptive but concise.",
		"code_from_image": "Analyze this UI/interface image and generate appropriate code to recreate it.",
	}

	if prompt, exists := prompts[task]; exists {
		return prompt
	}
	
	return "Analyze this image and provide relevant information based on the content."
}

func (mt *MultimodalToolset) createDescriptionPrompt(style, perspective string, focusAreas []string) string {
	basePrompt := "Describe this image"
	
	switch style {
	case "detailed":
		basePrompt += " in comprehensive detail"
	case "concise":
		basePrompt += " concisely"
	case "creative":
		basePrompt += " in a creative, engaging manner"
	case "technical":
		basePrompt += " with technical precision"
	}
	
	switch perspective {
	case "artistic":
		basePrompt += " from an artistic perspective, focusing on composition, lighting, and visual elements"
	case "accessibility":
		basePrompt += " for accessibility purposes, ensuring clarity for visually impaired users"
	case "objective":
		basePrompt += " objectively, focusing on factual content"
	}
	
	if len(focusAreas) > 0 {
		basePrompt += fmt.Sprintf(". Pay special attention to: %s", strings.Join(focusAreas, ", "))
	}
	
	return basePrompt + "."
}

func (mt *MultimodalToolset) createOCRPrompt(language string, preserveFormatting bool, outputFormat string) string {
	prompt := "Extract all text from this image"
	
	if language != "auto-detect" {
		prompt += fmt.Sprintf(" (text is in %s)", language)
	}
	
	if preserveFormatting {
		prompt += ". Preserve the original formatting, layout, and structure"
	}
	
	switch outputFormat {
	case "markdown":
		prompt += ". Format the output as markdown"
	case "structured":
		prompt += ". Structure the output with clear sections and hierarchy"
	case "plain":
		prompt += ". Output as plain text"
	}
	
	return prompt + "."
}

func (mt *MultimodalToolset) createContentAnalysisPrompt(analysisTypes []string, includeConfidence, includeCoordinates bool) string {
	prompt := "Analyze this image for the following:"
	
	for _, analysisType := range analysisTypes {
		switch analysisType {
		case "objects":
			prompt += "\n- Identify all objects and their properties"
		case "people":
			prompt += "\n- Detect people and describe their appearance, actions, and expressions"
		case "emotions":
			prompt += "\n- Analyze emotions and mood conveyed in the image"
		case "colors":
			prompt += "\n- Describe the color palette and color relationships"
		case "composition":
			prompt += "\n- Analyze the composition, framing, and visual balance"
		case "safety":
			prompt += "\n- Assess any safety concerns or inappropriate content"
		case "brand_detection":
			prompt += "\n- Identify any brands, logos, or commercial elements"
		}
	}
	
	if includeConfidence {
		prompt += "\n\nInclude confidence scores for your observations."
	}
	
	if includeCoordinates {
		prompt += "\n\nProvide approximate coordinates or regions for detected elements."
	}
	
	return prompt
}

func (mt *MultimodalToolset) createImageComparisonPrompt(comparisonType, outputFormat string, imageCount int) string {
	prompt := fmt.Sprintf("Compare these %d images", imageCount)
	
	switch comparisonType {
	case "similarity":
		prompt += " and identify similarities"
	case "differences":
		prompt += " and highlight differences"
	case "changes":
		prompt += " and describe changes between them"
	case "quality":
		prompt += " and assess their quality"
	case "style":
		prompt += " and compare their visual styles"
	}
	
	switch outputFormat {
	case "detailed":
		prompt += ". Provide a detailed analysis"
	case "structured":
		prompt += ". Structure your analysis with clear categories"
	case "summary":
		prompt += ". Provide a concise summary"
	}
	
	return prompt + "."
}

func (mt *MultimodalToolset) createCodeGenerationPrompt(codeType, framework string, requirements []string, includeComments bool) string {
	prompt := fmt.Sprintf("Generate %s code to recreate the UI shown in this image", codeType)
	
	if framework != "" {
		prompt += fmt.Sprintf(" using %s", framework)
	}
	
	if len(requirements) > 0 {
		prompt += fmt.Sprintf(". Additional requirements: %s", strings.Join(requirements, ", "))
	}
	
	if includeComments {
		prompt += ". Include explanatory comments in the code"
	}
	
	prompt += ". Make the code production-ready and follow best practices."
	
	return prompt
}

func (mt *MultimodalToolset) createAltTextPrompt(context, length string, includeMood bool) string {
	prompt := "Generate accessibility alt text for this image"
	
	if context != "" {
		prompt += fmt.Sprintf(" in the context of %s", context)
	}
	
	switch length {
	case "short":
		prompt += ". Keep it concise (under 50 characters)"
	case "long":
		prompt += ". Provide detailed description (100-200 characters)"
	case "medium":
		prompt += ". Provide moderate detail (50-100 characters)"
	}
	
	if includeMood {
		prompt += ". Include mood or atmosphere if relevant"
	}
	
	return prompt + "."
}

func (mt *MultimodalToolset) createDocumentProcessingPrompt(docType string, extractFields []string, structureOutput bool) string {
	prompt := fmt.Sprintf("Process this %s document image", docType)
	
	if len(extractFields) > 0 {
		prompt += fmt.Sprintf(" and extract the following fields: %s", strings.Join(extractFields, ", "))
	} else {
		prompt += " and extract all relevant information"
	}
	
	if structureOutput {
		prompt += ". Structure the output in JSON format with clear field names"
	}
	
	return prompt + "."
}

func (mt *MultimodalToolset) formatImageAnalysisResult(task string, response *models.InferenceResponse, originalImage string) map[string]interface{} {
	result := map[string]interface{}{
		"task":           task,
		"result":         response.Content,
		"model_used":     response.Model,
		"tokens_used":    response.Usage.TotalTokens,
		"processing_time": response.Latency.String(),
		"cost":           response.Cost,
	}
	
	// Add task-specific metadata
	switch task {
	case "extract_text":
		result["text_length"] = len(response.Content)
		result["estimated_words"] = len(strings.Fields(response.Content))
	case "detect_objects":
		result["object_count"] = mt.estimateObjectCount(response.Content)
	}
	
	return result
}

func (mt *MultimodalToolset) parseContentAnalysisResponse(content string, analysisTypes []string) map[string]interface{} {
	// This would implement sophisticated parsing of the response
	// For now, return structured result
	result := map[string]interface{}{
		"analysis_types": analysisTypes,
		"raw_analysis":   content,
	}
	
	// Add parsed sections based on analysis types
	for _, analysisType := range analysisTypes {
		result[analysisType] = mt.extractAnalysisSection(content, analysisType)
	}
	
	return result
}

func (mt *MultimodalToolset) estimateOCRConfidence(text string) float64 {
	// Simple heuristic for OCR confidence based on text characteristics
	if len(text) == 0 {
		return 0.0
	}
	
	// Check for common OCR errors (consecutive special characters, mixed case, etc.)
	confidence := 0.9
	
	specialCharCount := 0
	for _, char := range text {
		if !((char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z') || 
			 (char >= '0' && char <= '9') || char == ' ' || char == '\n') {
			specialCharCount++
		}
	}
	
	specialCharRatio := float64(specialCharCount) / float64(len(text))
	if specialCharRatio > 0.1 {
		confidence -= specialCharRatio
	}
	
	if confidence < 0.3 {
		confidence = 0.3
	}
	
	return confidence
}

func (mt *MultimodalToolset) estimateObjectCount(content string) int {
	// Simple estimation based on content analysis
	words := strings.Fields(strings.ToLower(content))
	objectIndicators := []string{"object", "item", "person", "vehicle", "building", "animal"}
	
	count := 0
	for _, word := range words {
		for _, indicator := range objectIndicators {
			if strings.Contains(word, indicator) {
				count++
				break
			}
		}
	}
	
	return count
}

func (mt *MultimodalToolset) extractAnalysisSection(content, analysisType string) interface{} {
	// This would implement sophisticated text parsing to extract specific sections
	// For now, return a placeholder
	return map[string]interface{}{
		"type":    analysisType,
		"content": "Analysis section extraction not yet implemented",
	}
}
