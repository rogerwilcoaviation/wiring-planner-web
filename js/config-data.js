// config-data.js — Embedded properties files from Resources/etc/
// Auto-generated from C:\Program Files (x86)\Wiring Planner\Resources\etc\

const CONFIG_FILES = [
  {
    name: "factory.properties",
    description: "XDO class mappings — maps XML element names to Java classes for deserialization",
    content: `ClientSettings = com.shared.xdo.ClientSettings
Project = com.shared.xdo.ProjectXdo
FileEntry = com.shared.xdo.FileEntryXDO
ListXDO = com.shared.xdo.ListXDO
ProjectEntry = com.shared.xdo.ProjectEntry
ProjectSettings = com.shared.xdo.ProjectSettingsXDO
ItemConnection = com.shared.xdo.ItemConnection
ECDesign = com.kronotek.ecable.io.xdo.ECDesignXdo
ECBlackBox = com.kronotek.ecable.io.xdo.ECBlackBoxXdo
ECCableAssembly = com.kronotek.ecable.io.xdo.ECCableAssemblyXdo
ECCable = com.kronotek.ecable.io.xdo.ECCableXdo
ECCableLogical = com.kronotek.ecable.io.xdo.ECCableLogicalXdo
ECCompList = com.kronotek.ecable.io.xdo.ECCompListXdo
ECComponent = com.kronotek.ecable.io.xdo.ECComponentXdo
ECConductorAttachPoint = com.kronotek.ecable.io.xdo.ECConductorAttachPointXdo
ECConductor = com.kronotek.ecable.io.xdo.ECConductorXdo
ECConnection = com.kronotek.ecable.io.xdo.ECConnectionXdo
ECConnector = com.kronotek.ecable.io.xdo.ECConnectorXdo
ECContact = com.kronotek.ecable.io.xdo.ECContactXdo
ECContactInfo = com.kronotek.ecable.io.xdo.ECContactInfoXdo
ECShield = com.kronotek.ecable.io.xdo.ECShieldXdo
ECTerminal = com.kronotek.ecable.io.xdo.ECTerminalXdo
ECTwist = com.kronotek.ecable.io.xdo.ECTwistXdo
ECTextBox = com.kronotek.ecable.io.xdo.ECTextBoxXdo
ECLibraryEntry = com.kronotek.ecable.io.xdo.ECLibraryEntryXdo
ECLibrary = com.kronotek.ecable.io.xdo.ECLibraryXdo
ECLibrarySettings = com.kronotek.ecable.io.xdo.ECLibrarySettingsXdo
ECLibrarySettingsEntry = com.kronotek.ecable.io.xdo.ECLibrarySettingsEntryXdo
ECDiagramLink = com.kronotek.ecable.io.xdo.ECDiagramLinkXdo
ECDiagram = com.kronotek.ecable.io.xdo.ECDiagramXdo
ECDiagramSettings = com.shared.xdo.ECDiagramSettingsXdo
ECFileLink = com.kronotek.ecable.io.xdo.ECFileLinkXdo
ECUIComponent = com.kronotek.ecable.io.xdo.ECUiXdo
ECLinear = com.kronotek.ecable.io.xdo.ECLinearXdo
ECMeasure = com.kronotek.ecable.io.xdo.ECMeasureXdo
ECNote = com.kronotek.ecable.io.xdo.ECNoteXdo
ECPassive = com.kronotek.ecable.io.xdo.ECPassiveXdo
SchematicTemplate = com.kronotek.ecable.io.xdo.ECSchematicTemplateXdo
StringProperty = com.kronotek.ecable.io.xdo.StringProperty
IntegerProperty = com.kronotek.ecable.io.xdo.IntegerProperty
BooleanProperty = com.kronotek.ecable.io.xdo.BooleanProperty
PropertyList = com.kronotek.ecable.io.xdo.PropertyList
Relation = com.kronotek.ecable.io.xdo.RelationXdo
RelationConnection = com.kronotek.ecable.io.xdo.RelationConnectionXdo
RelationMate = com.kronotek.ecable.io.xdo.RelationMateXdo
RelationList = com.kronotek.ecable.io.xdo.RelationList
Family = com.kronotek.ecable.io.xdo.ECFamily
FamilyList = com.kronotek.ecable.io.xdo.ECFamilyList
ECDataGroup = com.kronotek.ecable.io.xdo.ECDataGroupXdo
ECTable = com.kronotek.ecable.io.xdo.ECTableXdo
GCTemplate = com.kronotek.ecable.io.xdo.ECGCTemplateXdo
ECHarnessDataConnection = com.kronotek.ecable.io.xdo.ECHarnessDataConnectionXdo
group = com.shared.xdo.GroupXdo
PropertyGraphicalEntry = com.kronotek.ecable.io.xdo.PropertyGraphicalEntryXdo
GroupDataEntry = com.kronotek.ecable.io.xdo.GroupDataEntryXdo

FileReferenceHandler = com.sparescripts.xdo.FileReferenceHandlerXDO
FileReference = com.sparescripts.xdo.FileReferenceXDO
ZipReference = com.sparescripts.xdo.ZipReferenceXDO
TextSettings = com.sparescripts.xdo.TextSettingsXDO

ECCompBlackBox = com.kronotek.ecable.io.xdo.components.ECCompBlackBoxXdo
ECCompConnector = com.kronotek.ecable.io.xdo.components.ECCompConnectorXdo
ECCompGround = com.kronotek.ecable.io.xdo.components.ECCompGroundXdo
ECHandlerFileReference = com.shared.xdo.ECHandlerFileRefXDO

GraphicalData = com.kronotek.ecable.io.xdo.shapes.GraphicalDataXdo
ECShape = com.kronotek.ecable.io.xdo.shapes.ECShapeXdo
ECArc = com.kronotek.ecable.io.xdo.shapes.ECArcXdo
ECPolygon = com.kronotek.ecable.io.xdo.shapes.ECPolygonXdo
ECLine = com.kronotek.ecable.io.xdo.shapes.ECLineXdo
ECArcElliptical = com.kronotek.ecable.io.xdo.shapes.ECArcEllipticalXdo

#settings
WiringPlannerPreferences = com.shared.xdo.PreferencesXdo
SettingsLabels = com.kronotek.ecable.components.settings.xdo.SettingsLabelsXdo
SettingsGeneral = com.kronotek.ecable.components.settings.xdo.SettingsGeneralXdo

#ppj
DrawingComponent = com.onemileup.ppxdo.DrawingComponent
AircraftComponent = com.onemileup.ppxdo.AircraftComponent
Equipment = com.onemileup.ppxdo.Equipment
AircraftList = com.onemileup.ppxdo.AircraftList
AircraftModel = com.onemileup.ppxdo.AircraftModel
EquipmentDependancy = com.onemileup.ppxdo.EquipmentDependancy
EquipmentList = com.onemileup.ppxdo.EquipmentList
EquipmentManufacturer = com.onemileup.ppxdo.EquipmentManufacturer
Installation = com.onemileup.ppxdo.Installation
Participant = com.onemileup.ppxdo.Participant
Specification = com.onemileup.ppxdo.Specification
Template = com.onemileup.ppxdo.Template
WorkEntry = com.onemileup.ppxdo.WorkEntry
Workplan = com.onemileup.ppxdo.Workplan
WorkView = com.onemileup.ppxdo.WorkView
Rearview = com.onemileup.ppxdo.Rearview
Shape = com.onemileup.ppxdo.Shape
RearViewList = com.onemileup.ppxdo.RearviewList
Placard = com.onemileup.ppxdo.Placard
Line = com.onemileup.ppxdo.Line
HarnessInfo = com.onemileup.ppxdo.HarnessInfo
HarnessQuoteDetails = com.onemileup.ppxdo.HarnessQuoteDetails
SchematicEntry = com.onemileup.ppxdo.SchematicEntry
PanelImage=com.onemileup.ppxdo.PanelImage
CanvasTool=com.onemileup.ppxdo.CanvasTool
Preferences=com.onemileup.ppxdo.Preferences
EquipmentType=com.onemileup.ppxdo.EquipmentType
panelExport=com.onemileup.ppxdo.xdoImport.panelExport
equipmentInfo=com.onemileup.ppxdo.xdoImport.equipmentInfo
equipment=com.onemileup.ppxdo.xdoImport.equipment
userAddedInfo=com.onemileup.ppxdo.xdoImport.userAddedInfo
userAdded=com.onemileup.ppxdo.xdoImport.userAdded
labelsInfo=com.onemileup.ppxdo.xdoImport.labelsInfo
labels=com.onemileup.ppxdo.xdoImport.labels`
  },
  {
    name: "factory_ec_tools.properties",
    description: "Tool panel class mappings — defines the sidebar tool panels",
    content: `project_explorer = com.shared.components.tools.ToolProjectExplorer
ec_data = com.kronotek.ecable.components.tools.ECEditDataTool
search = com.shared.components.tools.ToolSearchResult`
  },
  {
    name: "JFBFactory.properties",
    description: "JSON factory mappings — LemonSqueezy licensing system",
    content: `PrintSettings=com.sparescripts.swing.components.printing.JSONPrintSettings
License=com.sparescripts.omu.license.LicenseJSON
EDDLicense=com.kronotek.ecable.edd.EddJSON

instance=com.kronotek.ecable.lemonsqueezy.LSInstanceJSON
DeactiveResponse=com.kronotek.ecable.lemonsqueezy.LSLicenseDeactiveJSON
ActivateResponse=com.kronotek.ecable.lemonsqueezy.LSLicenseJSON
license_key=com.kronotek.ecable.lemonsqueezy.LSLicenseKeyJSON
meta=com.kronotek.ecable.lemonsqueezy.LSMetaJSON

#array element`
  },
  {
    name: "JFBFactoryPSH.properties",
    description: "JSON factory mappings — Polar.sh licensing system",
    content: `PrintSettings=com.sparescripts.swing.components.printing.JSONPrintSettings
License=com.sparescripts.omu.license.LicenseJSON
EDDLicense=com.kronotek.ecable.edd.EddJSON

activation=com.kronotek.ecable.polarsh.PSHActivationJSON
billing_address=com.kronotek.ecable.polarsh.PSHBillingAddressJSON
customer=com.kronotek.ecable.polarsh.PSHCustomerJSON
license_key=com.kronotek.ecable.polarsh.PSHLicenseKeyJSON
meta=com.kronotek.ecable.polarsh.PSHMetaJSON
activation_response=com.kronotek.ecable.polarsh.PSHActivationResponseJSON`
  },
  {
    name: "log4j.properties",
    description: "Logging configuration — Log4j 2 settings for file and console output",
    content: `status = fatal, error
name= properties_configuration

# Give directory path where log files should get stored
property.basePath = \${sys:user.home}/.WiringPlanner/

# ConsoleAppender will print logs on console
appender.console.type = Console
appender.console.name = consoleLogger
appender.console.target = SYSTEM_OUT
appender.console.layout.type = PatternLayout

# Specify the pattern of the logs
appender.console.layout.pattern = %d{yyyy-MM-dd HH:mm:ss.SSS} %level [%t] [%c] [%M] [%l] - %msg%n

# RollingFileAppender will print logs in file which can be rotated based on time or size
appender.rolling.type = RollingFile
appender.rolling.name = fileLogger
appender.rolling.fileName= \${basePath}wplog.log
appender.rolling.filePattern= \${basePath}wplog_%d{yyyyMMdd}.log.gz
appender.rolling.layout.type = PatternLayout
appender.rolling.layout.pattern = %d{yyyy-MM-dd HH:mm:ss.SSS} %level [%t] [%c] [%M] [%l] - %msg%n
appender.rolling.policies.type = Policies

# Rotate log file each day and keep 30 days worth
appender.rolling.policies.time.type = TimeBasedTriggeringPolicy
appender.rolling.policies.time.interval = 1
appender.rolling.policies.time.modulate = true
appender.rolling.strategy.type = DefaultRolloverStrategy
appender.rolling.strategy.delete.type = Delete
appender.rolling.strategy.delete.basePath = \${basePath}
appender.rolling.strategy.delete.maxDepth = 1
appender.rolling.strategy.delete.ifLastModified.type = IfLastModified
# Delete files older than 30 days
appender.rolling.strategy.delete.ifLastModified.age = 30d

# Mention package name here in place of example
logger.example.name = example
logger.example.level = debug
logger.example.additivity = false
logger.example.appenderRef.rolling.ref = fileLogger
logger.example.appenderRef.console.ref = consoleLogger

# Configure root logger
rootLogger.level = fatal, error
rootLogger.additivity = false
rootLogger.appenderRef.rolling.ref = fileLogger
rootLogger.appenderRef.console.ref = consoleLogger`
  }
];
