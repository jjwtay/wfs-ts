/**
 * What the parser fills in for something that the schema requires and a document does not have.
 *
 * Without it, one missing element takes all that is around it along: the filters of a server without
 * a `Conformance` would be lost. It is only for what says little about the rest. What the rest is
 * about, such as the name of a feature type or of an operator, has no default, so that the whole is
 * left out.
 *
 * Each is empty or says that there is none, so that nothing is made up. The parser reports it as
 * `defaultUsed`.
 */

const FES = "{http://www.opengis.net/fes/2.0}";
const OWS = "{http://www.opengis.net/ows/1.1}";
const WFS = "{http://www.opengis.net/wfs/2.0}";

/** The defaults for WFS 2.0, by the type and the element or attribute. */
export const WFS20_DEFAULTS: Readonly<Record<string, unknown>> = {
  [`${OWS}ServiceIdentification/ServiceType`]: { value: "" },
  [`${OWS}ServiceProvider/ProviderName`]: "",
  [`${OWS}ServiceProvider/ServiceContact`]: {},
  // The code that OWS has for an exception without one of its own, as for those of WFS 1.0.0.
  [`${OWS}ExceptionType/@exceptionCode`]: "NoApplicableCode",
  [`${FES}Filter_Capabilities/Conformance`]: { Constraint: [] },
  [`${FES}Spatial_CapabilitiesType/GeometryOperands`]: { GeometryOperand: [] },
  [`${FES}Spatial_CapabilitiesType/SpatialOperators`]: { SpatialOperator: [] },
  [`${FES}Temporal_CapabilitiesType/TemporalOperands`]: { TemporalOperand: [] },
  [`${FES}Temporal_CapabilitiesType/TemporalOperators`]: { TemporalOperator: [] },
  [`${FES}AvailableFunctionType/Returns`]: "",
  [`${FES}ArgumentType/Type`]: "",
  [`${WFS}ParameterExpressionType/@type`]: "",
  [`${WFS}TransactionResponseType/TransactionSummary`]: {},
};
