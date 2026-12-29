using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using System.IO;
public static class DinerSceneSetup {
 [MenuItem("Food Tycoon/Open Demo Scene")]
 public static void OpenDemo() {
  const string path="Assets/Scenes/Diner.unity";
  if (!File.Exists(path)) {
   if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
   Directory.CreateDirectory("Assets/Scenes");
   var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
   EditorSceneManager.SaveScene(scene,path);
   EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(path,true)};
   AssetDatabase.Refresh();
  } else EditorSceneManager.OpenScene(path);
 }
}
