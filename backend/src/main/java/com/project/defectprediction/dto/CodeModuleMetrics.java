package com.project.defectprediction.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class CodeModuleMetrics {
    @JsonProperty("file_name")
    private String fileName;
    
    private Double loc;

    @JsonProperty("v_g")
    private Double v_g;

    @JsonProperty("ev_g")
    private Double ev_g;

    @JsonProperty("iv_g")
    private Double iv_g;
    
    // Halstead metrics
    private Double n;
    private Double v;
    private Double l;
    private Double d;
    private Double e;
    private Double b;
    private Double t;

    // Line metrics
    @JsonProperty("lOComment")
    private Double lOComment;

    @JsonProperty("lOBlank")
    private Double lOBlank;

    @JsonProperty("locCodeAndComment")
    private Double locCodeAndComment;

    // Operator/Operand metrics
    @JsonProperty("uniq_Op")
    private Double uniq_Op;

    @JsonProperty("uniq_Opnd")
    private Double uniq_Opnd;

    @JsonProperty("total_Op")
    private Double total_Op;

    @JsonProperty("total_Opnd")
    private Double total_Opnd;

    @JsonProperty("branchCount")
    private Double branchCount;
}
