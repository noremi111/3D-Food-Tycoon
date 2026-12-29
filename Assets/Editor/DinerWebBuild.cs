using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;
public static class DinerWebBuild {
 public static void BuildCI(){try{Build();if(!File.Exists("Builds/WebGL/index.html"))throw new System.Exception("Missing WebGL output.");EditorApplication.Exit(0);}catch(System.Exception e){Debug.LogException(e);EditorApplication.Exit(1);}}
 [MenuItem("Food Tycoon/Build Mobile WebGL")]
 public static void Build(){
  if(!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.WebGL,BuildTarget.WebGL))
   throw new System.Exception("Install WebGL Build Support through Unity Hub.");
  if(!Application.isBatchMode&&!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())return;
  Directory.CreateDirectory("Assets/Scenes");Directory.CreateDirectory("Assets/Resources");
  var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
  const string path="Assets/Scenes/WebEntry.unity";
  EditorSceneManager.SaveScene(scene,path);
  var mat=AssetDatabase.LoadAssetAtPath<Material>("Assets/Resources/RuntimeStandard.mat");
  if(mat==null){mat=new Material(Shader.Find("Standard"));AssetDatabase.CreateAsset(mat,"Assets/Resources/RuntimeStandard.mat");}
  AssetDatabase.SaveAssets();AssetDatabase.Refresh();
  PlayerSettings.productName="3D Food Tycoon";
  PlayerSettings.companyName="Food Tycoon";
  PlayerSettings.WebGL.template="PROJECT:MobileDiner";
  PlayerSettings.WebGL.compressionFormat=WebGLCompressionFormat.Disabled;
  PlayerSettings.WebGL.dataCaching=false;
  PlayerSettings.defaultScreenWidth=960;
  PlayerSettings.defaultScreenHeight=540;
  var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{path},locationPathName="Builds/WebGL",target=BuildTarget.WebGL,options=BuildOptions.None});
  if(report.summary.result!=BuildResult.Succeeded)throw new System.Exception("WebGL build failed: "+report.summary.result);
  Debug.Log("WebGL build complete: Builds/WebGL/index.html");
 }
}